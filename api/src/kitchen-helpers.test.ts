import { describe, expect, test } from 'bun:test'
import { buildGroceryList, combineAmounts, formatQuantity, parseAmount } from './kitchen-helpers'

describe('parseAmount', () => {
  test('whole numbers, decimals, fractions and mixed numbers', () => {
    expect(parseAmount('2 cups')).toEqual({ quantity: 2, unit: 'cups' })
    expect(parseAmount('0.5 lb')).toEqual({ quantity: 0.5, unit: 'lb' })
    expect(parseAmount('1/2 tsp')).toEqual({ quantity: 0.5, unit: 'tsp' })
    expect(parseAmount('1 1/2 cups')).toEqual({ quantity: 1.5, unit: 'cups' })
    expect(parseAmount('1½ cups')).toEqual({ quantity: 1.5, unit: 'cups' })
    expect(parseAmount('¼ cup')).toEqual({ quantity: 0.25, unit: 'cup' })
    expect(parseAmount('3')).toEqual({ quantity: 3, unit: '' })
    expect(parseAmount('200g')).toEqual({ quantity: 200, unit: 'g' })
  })

  test('null when there is no number', () => {
    expect(parseAmount('a pinch')).toBeNull()
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('1/0 cup')).toBeNull()
  })
})

test('formatQuantity', () => {
  expect(formatQuantity(3)).toBe('3')
  expect(formatQuantity(1.5)).toBe('1 1/2')
  expect(formatQuantity(1 / 3)).toBe('1/3')
  expect(formatQuantity(2.4)).toBe('2.4')
})

describe('combineAmounts', () => {
  test('adds amounts in the same unit', () => {
    expect(combineAmounts(['1 cup', '2 cups'])).toBe('3 cups')
    expect(combineAmounts(['1/2 cup', '1/4 cup'])).toBe('3/4 cup')
    expect(combineAmounts(['2', '3'])).toBe('5')
  })

  test('lists amounts it cannot add', () => {
    expect(combineAmounts(['1 cup', '200 g', 'a pinch'])).toBe('1 cup + 200 g + a pinch')
  })

  test('ignores empty amounts', () => {
    expect(combineAmounts(['', ' '])).toBe('')
    expect(combineAmounts(['', '1 can'])).toBe('1 can')
  })
})

describe('buildGroceryList', () => {
  const tacos = {
    title: 'Tacos',
    ingredients: [
      { amount: '1 lb', name: 'Ground beef', aisle: 'Meat & fish' },
      { amount: '1', name: 'Onion', aisle: 'Produce' },
    ],
  }
  const chili = {
    title: 'Chili',
    ingredients: [
      { amount: '2', name: 'onion', aisle: 'Other' },
      { amount: '2 lb', name: 'ground beef', aisle: 'Meat & fish' },
    ],
  }

  test('merges the same ingredient across recipes, whatever its case', () => {
    const list = buildGroceryList([tacos, chili], [], [])
    expect(list).toEqual([
      { key: 'ground beef', name: 'Ground beef', amount: '3 lb', aisle: 'Meat & fish', recipes: ['Tacos', 'Chili'], extra_ids: [], checked: false },
      { key: 'onion', name: 'Onion', amount: '3', aisle: 'Produce', recipes: ['Tacos', 'Chili'], extra_ids: [], checked: false },
    ])
  })

  test('a recipe planned twice counts twice', () => {
    const list = buildGroceryList([tacos, tacos], [], [])
    expect(list.find((i) => i.key === 'onion')).toMatchObject({ amount: '2', recipes: ['Tacos'] })
  })

  test('things added by hand join the list, and merge with a recipe\'s', () => {
    const list = buildGroceryList(
      [tacos],
      [
        { id: 7, amount: '2', name: 'onion', aisle: 'Other' },
        { id: 8, amount: '', name: 'Paper towels', aisle: 'Household' },
      ],
      ['paper towels'],
    )
    expect(list.find((i) => i.key === 'onion')).toMatchObject({ amount: '3', extra_ids: [7], aisle: 'Produce' })
    expect(list.find((i) => i.key === 'paper towels')).toMatchObject({ amount: '', extra_ids: [8], recipes: [], checked: true })
  })

  test('an aisle of Other gives way to a real one', () => {
    const list = buildGroceryList([chili, tacos], [], [])
    expect(list.find((i) => i.key === 'onion')!.aisle).toBe('Produce')
  })
})
