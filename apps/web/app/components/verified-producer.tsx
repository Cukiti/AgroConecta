import Image from 'next/image';

export function VerifiedProducer({ size = 20 }: { size?: 20 | 32 }) {
  return (
    <Image
      className="verified-producer"
      src={`/pixel/verified-producer-${size}.png`}
      width={size}
      height={size}
      unoptimized
      alt="Productor verificado"
      title="Productor verificado"
    />
  );
}
