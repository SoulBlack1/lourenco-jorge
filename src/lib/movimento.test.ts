import { expect, it } from 'vitest';
import { podeMover } from './movimento';

it('sem navegador (testes, servidor), não anima nem quebra', () => {
  expect(podeMover()).toBe(false);
});
