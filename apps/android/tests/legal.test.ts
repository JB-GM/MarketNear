import { test } from 'node:test';
import assert from 'node:assert/strict';
import { legalUrl, reviewCountLabel, starsLabel } from '../src/legal-text';

test('políticas abren la web pública y reseñas usan singular y estrellas', () => {
  assert.equal(legalUrl('privacidad', 'https://marketnear.onrender.com'), 'https://marketnear.onrender.com/#/privacidad');
  assert.equal(legalUrl('terminos', 'https://otro.example/'), 'https://otro.example/#/terminos');
  assert.equal(legalUrl('privacidad', 'http://192.168.1.20:3000'), 'https://marketnear.onrender.com/#/privacidad');
  assert.equal(legalUrl('terminos', ''), 'https://marketnear.onrender.com/#/terminos');
  assert.equal(reviewCountLabel(1), '1 reseña');
  assert.equal(reviewCountLabel(2), '2 reseñas');
  assert.equal(starsLabel(5), '★★★★★');
  assert.equal(starsLabel(3.6), '★★★★☆');
  assert.equal(starsLabel(0), '☆☆☆☆☆');
});
