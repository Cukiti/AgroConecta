'use client';

import { useState } from 'react';
import { productReviewsSchema, reviewPhrases, type ProductReview } from '@agroconecta/contracts';
import { apiRequest, useAuth } from './auth-provider';
import { PixelButton } from './pixel-controls';
import { useRemote } from './workspace-access';
import { pluralize } from './format';

const reviewDate = new Intl.DateTimeFormat('es-DO', {
  timeZone: 'America/Santo_Domingo', day: 'numeric', month: 'short', year: 'numeric',
});
const ratingNumber = new Intl.NumberFormat('es-DO', { maximumFractionDigits: 1 });

function Stars({ score }: { score: number }) {
  const filled = Math.round(score);
  return <span className="detail-stars" role="img" aria-label={ratingNumber.format(score) + ' de 5 estrellas'}>
    {'★'.repeat(filled)}{'☆'.repeat(5 - filled)}
  </span>;
}
function ReviewText({ review }: { review: ProductReview }) {
  return (
    <div className="review-text">
      <span aria-label={review.score + ' de 5 estrellas'}>
        {'★'.repeat(review.score)}
        {'☆'.repeat(5 - review.score)}
      </span>
      {review.phrase && (
        <p>
          <strong>{review.phrase}</strong>
        </p>
      )}
      {review.comment && <p>{review.comment}</p>}
      {review.reply && (
        <p>
          <strong>Respuesta del productor</strong>
          <br />
          {review.reply}
        </p>
      )}
    </div>
  );
}

export function PublicReviews({ productId }: { productId: string }) {
  const [page, setPage] = useState(1);
  const { data, error, reload } = useRemote(
    '/products/' + productId + '/reviews?pageSize=10&page=' + page,
    productReviewsSchema,
  );
  return (
    <section className="detail-reviews" aria-label="Reseñas de compradores">
      <h2>Reseñas de compradores</h2>
      {error ? (
        <p role="alert">
          {error}{' '}
          <PixelButton icon="refresh" onClick={reload}>
            Reintentar
          </PixelButton>
        </p>
      ) : !data ? (
        <p role="status">Cargando reseñas…</p>
      ) : data.meta.total === 0 ? (
        <p>Este producto todavía no tiene reseñas.</p>
      ) : (
        <>
          <div className="detail-review-summary">
            <p><strong>{ratingNumber.format(data.average ?? 0)}</strong> de 5<br />
              <Stars score={data.average ?? 0} /><br />
              {pluralize(data.meta.total, 'reseña')}
            </p>
            {data.distribution && <ol className="detail-review-distribution" aria-label="Reseñas por número de estrellas">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = data.distribution?.[stars - 1] ?? 0;
                return <li key={stars} aria-label={`${pluralize(stars, 'estrella')}, ${pluralize(count, 'reseña')}`}>
                  <span>{stars} ★</span>
                  <span className="detail-review-track" aria-hidden="true">
                    <span style={{ width: `${100 * count / data.meta.total}%` }} />
                  </span>
                  <span>{count}</span>
                </li>;
              })}
            </ol>}
          </div>
          <ul className="detail-review-list">
            {data.data.map((review, i) => <li key={page + '-' + i} className="detail-review-card">
              <div className="detail-review-author">
                <span className="detail-review-avatar" aria-hidden="true">CC</span>
                <div><strong>Compra confirmada</strong><br />
                  <time dateTime={review.createdAt}>{reviewDate.format(new Date(review.createdAt))}</time>
                </div>
              </div>
              <Stars score={review.score} />
              {review.phrase && <h3>{review.phrase}</h3>}
              {review.comment && <p>{review.comment}</p>}
              {review.reply && <p className="detail-review-reply"><strong>Respuesta del productor</strong><br />{review.reply}</p>}
            </li>)}
          </ul>
          {data.meta.totalPages > 1 && (
            <div className="workspace-actions">
              <PixelButton icon="previous" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Anterior
              </PixelButton>
              <PixelButton
                icon="next"
                disabled={page >= data.meta.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Siguiente
              </PixelButton>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function LineReview({
  orderId,
  line,
  review,
  customer,
  canReply,
  reload,
}: {
  orderId: string;
  line: { productId: string; name: string };
  review?: ProductReview;
  customer: boolean;
  canReply: boolean;
  reload: () => void;
}) {
  const { session } = useAuth();
  const [score, setScore] = useState(0);
  const [phrase, setPhrase] = useState<ProductReview['phrase']>();
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<ProductReview>();
  const current = saved?.reply ? saved : review ?? saved;
  const reply = !customer && canReply && !!current && !current.reply;
  if (!customer && !current) return null;

  async function save() {
    if (busy || !session) return;
    setBusy(true);
    setError('');
    try {
      const path =
        (customer ? '/customer' : '/producer') +
        '/orders/' +
        orderId +
        '/reviews/' +
        line.productId +
        (reply ? '/reply' : '');
      const body = reply ? { reply: comment } : { score, phrase, comment };
      const result = await apiRequest(path, body, session.meta.csrfToken, 'PUT');
      setSaved(result.data);
      setComment('');
      reload();
    } catch {
      setError('No se pudo guardar. Revisa tu conexión y vuelve a intentarlo.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label={'Reseña de ' + line.name} className="line-review">
      <h4>{line.name}</h4>
      {current && <ReviewText review={current} />}
      {((customer && !current) || reply) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
          aria-busy={busy}
        >
          {customer && (
            <>
              <fieldset disabled={busy}>
                <legend>¿Qué te pareció el producto?</legend>
                <div className="workspace-actions">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label className="review-star" key={n}>
                      <input
                        type="radio"
                        name={'stars-' + line.productId}
                        value={n}
                        checked={score === n}
                        aria-label={n + ' de 5 estrellas'}
                        onChange={() => setScore(n)}
                      />
                      <span aria-hidden="true">{n <= score ? '★' : '☆'}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="workspace-actions" aria-label="Frases para la reseña">
                {reviewPhrases.map((option) => (
                  <PixelButton
                    icon="review"
                    type="button"
                    key={option}
                    disabled={busy}
                    aria-pressed={phrase === option}
                    className={phrase === option ? '' : 'secondary'}
                    onClick={() => setPhrase(phrase === option ? undefined : option)}
                  >
                    {option}
                  </PixelButton>
                ))}
              </div>
            </>
          )}
          <label className="field">
            {reply ? 'Respuesta del productor' : 'Tu comentario (opcional)'}
            <textarea
              maxLength={600}
              disabled={busy}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </label>
          <PixelButton icon="save" disabled={busy || (reply ? !comment.trim() : !score)}>
            {busy ? 'Guardando…' : reply ? 'Publicar respuesta' : 'Publicar reseña'}
          </PixelButton>
        </form>
      )}
      {saved && <p role="status">{customer ? 'Reseña publicada.' : 'Respuesta publicada.'}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
