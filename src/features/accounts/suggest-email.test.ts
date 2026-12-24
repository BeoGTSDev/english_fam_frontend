import { expect, it } from 'vitest'
import { suggestEmailName } from './suggest-email'

it('puts the given name first, then the initials and the first number', () => {
  expect(suggestEmailName('Lê Mạnh Cường', [])).toBe('CuongLM1')
  expect(suggestEmailName('  Đỗ   Thị Ánh  Đào ', [])).toBe('DaoDTA1')
  expect(suggestEmailName('Hoa', [])).toBe('Hoa1')
  expect(suggestEmailName(' ', [])).toBe('')
})

it('continues after the highest number, whatever the letters look like', () => {
  const used = [
    'cuonglm1@efa.com',
    'CuongLM3@efa.com',
    'cuonglm9@example.test',
    'cuonglmx7@efa.com',
    'cuonglma8@efa.com',
    null,
  ]
  expect(suggestEmailName('Lê Mạnh Cường', used)).toBe('CuongLM4')
  expect(suggestEmailName('Lương Minh Cường', used)).toBe('CuongLM4')
})
