const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const c = require('../dist');
const id = () => randomUUID();
const registration = {
  name: ' Ana ',
  email: ' ANA+finca@EXAMPLE.COM ',
  password: 'a long passphrase with spaces',
  role: 'producer',
  producer: { businessName: 'Finca A', location: 'Zona A' },
};

test('selección local exacta: positiva, escala por unidad, agotado y reducción de inventario', () => {
  for (const quantity of ['', '0', '-1', '1e2', '1,5', '0.0001', '100000000000'])
    assert.equal(c.checkQuantitySelection(quantity, '10', 3).valid, false);
  assert.deepEqual(c.checkQuantitySelection('0.001', '0.001', 3), {
    valid: true,
    quantity: '0.001',
  });
  assert.equal(c.checkQuantitySelection('1.000', '2', 0).valid, false);
  assert.equal(c.checkQuantitySelection('2', '2', 0).valid, true);
  assert.equal(c.checkQuantitySelection('99999999999.999', '99999999999.999', 3).valid, true);
  assert.equal(
    c.checkQuantitySelection('99999999999.999', '99999999999.998', 3).reason,
    'exceeds_stock',
  );
  const selection = '5.125';
  assert.equal(c.checkQuantitySelection(selection, '6', 3).valid, true);
  assert.equal(c.checkQuantitySelection(selection, '5', 3).reason, 'exceeds_stock');
  assert.equal(c.checkQuantitySelection('1', '0', 0).reason, 'sold_out');
  assert.equal(c.checkQuantitySelection('4', '24', 0, '5').reason, 'below_minimum');
  assert.equal(c.checkQuantitySelection('5.5', '24', 0, '5').reason, 'invalid');
  assert.equal(c.checkQuantitySelection('25', '24', 0, '5').available, '24');
  assert.equal(c.checkQuantitySelection('5', '24', 0, '5').valid, true);
  assert.equal(c.presentationMoney('5', 'caja', '502.50'), '5 cajas · RD$ 502.50');
  assert.equal(c.checkQuantitySelection('1.5', '12.125', 3).valid, true);
  assert.equal(c.stepQuantity('', 1, '10', 0, '2'), '2');
  assert.equal(c.stepQuantity('2', 1, '10', 0, '2'), '3');
  assert.equal(c.stepQuantity('2', -1, '10', 0, '2'), '2');
  assert.equal(c.stepQuantity('10', 1, '10', 0), '10');
  assert.equal(c.stepQuantity('2.125', 1, '6', 3), '3.125');
  assert.equal(c.stepQuantity('2.125', -1, '6', 3), '1.125');
});

test('recuperación exige token opaco exacto, contraseña sin transformar y DTO sin escalada', () => {
  const token = 'ab'.repeat(32);
  const password = ' Frase de recuperación con espacios ';
  assert.deepEqual(c.resetRequestInputSchema.parse({ email: ' ANA+finca@EXAMPLE.COM ' }), {
    email: 'ana+finca@example.com',
  });
  assert.equal(c.resetConfirmInputSchema.parse({ token, password }).password, password);
  for (const input of [
    { token: ` ${token}`, password },
    { token: token.slice(1), password },
    { token, password: 'corta' },
    { token, password, userId: id() },
  ])
    assert.equal(c.resetConfirmInputSchema.safeParse(input).success, false);
});

test('registro normaliza correo sin eliminar etiquetas y rechaza escalada o campos ajenos', () => {
  const parsed = c.registerInputSchema.parse(registration);
  assert.equal(parsed.email, 'ana+finca@example.com');
  assert.equal(parsed.name, 'Ana');
  for (const value of [
    { ...registration, role: 'admin' },
    { ...registration, approvalStatus: 'approved' },
    { ...registration, producer: { ...registration.producer, userId: id() } },
    { ...registration, role: 'client' },
  ]) {
    assert.equal(c.registerInputSchema.safeParse(value).success, false);
  }
  assert.equal(
    c.registerInputSchema.parse({
      name: 'Ana',
      email: 'a@example.com',
      password: registration.password,
      role: 'client',
    }).role,
    'client',
  );
});

test('decimales exactos rechazan coerción, redondeo y límites inválidos antes de persistir', () => {
  assert.equal(c.priceSchema.parse('45.5'), '45.50');
  assert.equal(c.priceSchema.parse('9999999999.99'), '9999999999.99');
  assert.equal(c.stockSchema.parse('1.500'), '1.5');
  for (const value of [
    45,
    '0',
    '-1',
    '-0.001',
    '1e2',
    '1,5',
    'NaN',
    'Infinity',
    ' 1',
    '01',
    '0.0004',
    '1.001',
    '10000000000.00',
  ]) {
    assert.equal(c.priceSchema.safeParse(value).success, false, String(value));
  }
  for (const value of ['-0.0001', '0.0004', '1e1', NaN, '100000000000'])
    assert.equal(c.stockSchema.safeParse(value).success, false);
  assert.equal(c.validateQuantityForScale('1.125', 3), '1.125');
  assert.equal(c.validateQuantityForScale('1', 0), '1');
  assert.throws(() => c.validateQuantityForScale('1.5', 0));
  assert.throws(() => c.validateQuantityForScale('1.000', 0));
});

test('mutaciones exigen cambios y versión, DOP, imágenes propias identificables y sin duplicados', () => {
  const image = id();
  const product = {
    name: 'A',
    description: 'Producto',
    price: '2',
    currency: 'DOP',
    stock: '1',
    categoryCode: 'test-fruta',
    unitCode: 'saco',
    imageAssetIds: [image],
  };
  assert.equal(c.productCreateInputSchema.parse(product).price, '2.00');
  assert.equal(c.productCreateInputSchema.parse({ ...product, stock: '1.000' }).stock, '1.000');
  for (const changes of [
    { currency: 'USD' },
    { imageAssetIds: [image, image] },
    { producerId: id() },
    { quantityScale: 3 },
  ]) {
    assert.equal(c.productCreateInputSchema.safeParse({ ...product, ...changes }).success, false);
  }
  for (const schema of [c.profileUpdateInputSchema, c.productUpdateInputSchema]) {
    assert.equal(schema.safeParse({ version: 1 }).success, false);
    assert.equal(schema.safeParse({ version: '1', name: 'A' }).success, false);
  }
  assert.equal(
    c.productUpdateInputSchema.safeParse({ version: 1, unitCode: 'libra' }).success,
    false,
  );
  assert.equal(
    c.profileUpdateInputSchema.safeParse({ version: 1, publicContact: null }).success,
    true,
  );
  assert.equal(
    c.producerStatusInputSchema.safeParse({ version: 1, status: 'suspended' }).success,
    false,
  );
  assert.equal(
    c.productVisibilityInputSchema.safeParse({ version: 1, hidden: true }).success,
    false,
  );
});

test('paginación/query no coerciona booleanos ambiguos, arreglos o valores fuera de rango', () => {
  assert.deepEqual(c.paginationQuerySchema.parse({}), { page: 1, pageSize: 20 });
  for (const value of [
    { page: '0' },
    { page: '-1' },
    { pageSize: '101' },
    { page: ['1', '2'] },
    { page: '1e2' },
    { extra: 'x' },
  ])
    assert.equal(c.paginationQuerySchema.safeParse(value).success, false);
  assert.equal(c.adminProductQuerySchema.parse({ hidden: 'false' }).hidden, false);
  assert.equal(c.adminProductQuerySchema.safeParse({ hidden: '0' }).success, false);
  assert.deepEqual(c.paginationMeta(1, 20, 0), { page: 1, pageSize: 20, total: 0, totalPages: 0 });
});

test('ubica municipios y distingue provincias con nombres parecidos', () => {
  assert.equal(c.provinceForLocation('constánza'), 'La Vega');
  assert.equal(c.provinceForLocation('Sector X, Juan Santiago'), 'Elías Piña');
  assert.equal(c.provinceForLocation('San Ignacio de Sabaneta, Santiago Rodríguez'), 'Santiago Rodríguez');
  assert.equal(c.provinceForLocation('Santo Domingo de Guzmán'), 'Distrito Nacional');
  assert.equal(c.provinceForLocation('Montecristi'), 'Monte Cristi');
  assert.equal(c.provinceForLocation('Zona sin provincia identificable'), undefined);
});

test('JSON rechaza duplicados también escapados/anidados antes de perder claves', () => {
  for (const source of [
    '{"role":"client","role":"admin"}',
    '{"role":"a","ro\\u006ce":"b"}',
    '{"x":[{"a":1,"a":2}]}',
  ])
    assert.throws(() => c.parseStrictJson(source));
  assert.deepEqual(c.parseStrictJson('{"x":[{"a":1},{"a":2}],"text":"a, \\"a\\""}'), {
    x: [{ a: 1 }, { a: 2 }],
    text: 'a, "a"',
  });
  assert.throws(() => c.parseStrictJson('{bad}'));
});

test('serialización pública no filtra secretos y visibilidad se deriva del estado vigente', () => {
  const producer = {
    id: id(),
    businessName: 'Finca',
    location: 'Zona',
    description: 'Hola',
    publicContact: null,
    photo: null,
    version: 1,
    user: { active: true, passwordHash: 'secret', emailCanonical: 'private@example.com' },
    approvalStatus: 'approved',
  };
  const assetId = id();
  const product = {
    id: id(),
    producerId: producer.id,
    name: 'Tomate',
    description: 'Fresco',
    price: '2.5',
    stock: '0.000',
    currency: 'DOP',
    unit: { code: 'libra', label: 'Libra', quantityScale: 3, secret: 'hidden' },
    category: { code: 'test-fruta', label: 'Prueba' },
    images: [{ position: 0, media: { id: assetId, state: 'ready', storageKey: 'private/key' } }],
    producer,
    version: 1,
    hiddenAt: null,
    hiddenReason: null,
    deletedAt: null,
    passwordHash: 'secret',
  };
  const response = c.toProductPublic(product);
  assert.equal(response.price, '2.50');
  assert.equal(response.stock, '0');
  assert.equal(response.availability, 'sold_out');
  assert.equal(response.images[0].url, `/api/v1/media/${assetId}`);
  for (const secret of [
    'passwordHash',
    'storageKey',
    'emailCanonical',
    'approvalStatus',
    'hiddenReason',
  ])
    assert.equal(JSON.stringify(response).includes(secret), false);
  assert.equal(JSON.stringify(c.toProducerPublic(producer)).includes('private@example.com'), false);
  for (const status of ['pending', 'rejected', 'suspended'])
    assert.throws(() =>
      c.toProductPublic({ ...product, producer: { ...producer, approvalStatus: status } }),
    );
  assert.throws(() =>
    c.toProductPublic({ ...product, producer: { ...producer, user: { active: false } } }),
  );
  assert.throws(() => c.toProductPublic({ ...product, hiddenAt: new Date() }));
  assert.throws(() => c.toProductPublic({ ...product, deletedAt: new Date() }));
  assert.throws(() => c.toProductPublic({ ...product, images: [] }));
  assert.throws(() =>
    c.toProductPublic({
      ...product,
      images: [{ position: 0, media: { id: assetId, state: 'pending' } }],
    }),
  );
  assert.equal(
    c.deriveProductVisibility({ ...product, deletedAt: 'date', hiddenAt: 'date' }),
    'deleted',
  );
  assert.equal(Object.keys(c.apiRoutes).length, 52);
  assert.equal(c.accountNameInputSchema.safeParse({ name: '  Ana  ' }).data.name, 'Ana');
  assert.equal(c.accountNameInputSchema.safeParse({ name: '<b>Ana</b>' }).success, false);
  assert.equal(c.inboxSchema.safeParse({ data: [] }).success, true);
  assert.equal(c.orderMessageInputSchema.safeParse({ text: '  Hola  ' }).data.text, 'Hola');
  assert.equal(c.orderMessageInputSchema.safeParse({ text: '<b>Hola</b>' }).success, false);
  assert.equal(c.orderMessageInputSchema.safeParse({ text: '' }).success, false);
});
