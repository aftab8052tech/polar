import type { schemas } from '@polar-sh/client'
import { describe, expect, it } from 'vitest'
import {
  createCheckout,
  createFixedPrice,
  createSeatBasedPrice,
  createUnitBasedPrice,
} from './test-utils/makeCheckout'
import {
  getFixedPrice,
  getSeatPrice,
  getUnitPrice,
  hasProductCheckout,
} from './guards'

describe('hasProductCheckout', () => {
  const baseCheckout = {
    id: 'checkout_1',
    status: 'open',
    amount: 1000,
    currency: 'usd',
  } as schemas['CheckoutPublic']

  it('returns true when product and prices are present', () => {
    const checkout = {
      ...baseCheckout,
      product: { id: 'prod_1', name: 'Test' },
      prices: { prod_1: [] },
    } as unknown as schemas['CheckoutPublic']

    expect(hasProductCheckout(checkout)).toBe(true)
  })

  it('returns false when product is null', () => {
    const checkout = {
      ...baseCheckout,
      product: null,
      prices: { prod_1: [] },
    } as unknown as schemas['CheckoutPublic']

    expect(hasProductCheckout(checkout)).toBe(false)
  })

  it('returns false when prices is null', () => {
    const checkout = {
      ...baseCheckout,
      product: { id: 'prod_1', name: 'Test' },
      prices: null,
    } as unknown as schemas['CheckoutPublic']

    expect(hasProductCheckout(checkout)).toBe(false)
  })

  it('returns false when both product and prices are null', () => {
    const checkout = {
      ...baseCheckout,
      product: null,
      prices: null,
    } as unknown as schemas['CheckoutPublic']

    expect(hasProductCheckout(checkout)).toBe(false)
  })
})

describe('getFixedPrice', () => {
  it('returns the fixed price when combined with a seat price', () => {
    const fixedPrice = createFixedPrice({ id: 'price_fixed' })
    const seatPrice = createSeatBasedPrice({ id: 'price_seat' })
    const checkout = createCheckout({
      product_price: seatPrice,
      prices: { prod_1: [fixedPrice, seatPrice] },
    })

    expect(getFixedPrice(checkout)).toBe(fixedPrice)
  })

  it('returns null when there is no fixed price', () => {
    const seatPrice = createSeatBasedPrice({ id: 'price_seat' })
    const checkout = createCheckout({
      product_price: seatPrice,
      prices: { prod_1: [seatPrice] },
    })

    expect(getFixedPrice(checkout)).toBeNull()
  })

  it('returns the fixed price matching the checkout currency', () => {
    const usdPrice = createFixedPrice({
      id: 'price_fixed_usd',
      price_currency: 'usd',
    })
    const eurPrice = createFixedPrice({
      id: 'price_fixed_eur',
      price_currency: 'eur',
    })
    const checkout = createCheckout({
      currency: 'eur',
      product_price: eurPrice,
      prices: { prod_1: [usdPrice, eurPrice] },
    })

    expect(getFixedPrice(checkout)).toBe(eurPrice)
  })

  it('matches price currency case-insensitively', () => {
    const eurPrice = createFixedPrice({
      id: 'price_fixed_eur',
      price_currency: 'eur',
    })
    const checkout = createCheckout({
      currency: 'EUR',
      product_price: eurPrice,
      prices: { prod_1: [eurPrice] },
    })

    expect(getFixedPrice(checkout)).toBe(eurPrice)
  })

  it('returns null when prices map has no entry for the checkout product', () => {
    const fixedPrice = createFixedPrice({ id: 'price_fixed' })
    const checkout = createCheckout({
      product_price: fixedPrice,
      prices: { other_prod: [fixedPrice] },
    })

    expect(getFixedPrice(checkout)).toBeNull()
  })
})

describe('getSeatPrice', () => {
  it('returns the seat-based price matching the checkout currency', () => {
    const usdSeat = createSeatBasedPrice({
      id: 'price_seat_usd',
      price_currency: 'usd',
    })
    const eurSeat = createSeatBasedPrice({
      id: 'price_seat_eur',
      price_currency: 'eur',
    })
    const checkout = createCheckout({
      currency: 'eur',
      product_price: eurSeat,
      prices: { prod_1: [usdSeat, eurSeat] },
    })

    expect(getSeatPrice(checkout)).toBe(eurSeat)
  })

  it('returns null when there is no seat-based price', () => {
    const fixedPrice = createFixedPrice({ id: 'price_fixed' })
    const checkout = createCheckout({
      product_price: fixedPrice,
      prices: { prod_1: [fixedPrice] },
    })

    expect(getSeatPrice(checkout)).toBeNull()
  })
})

describe('getUnitPrice', () => {
  it('returns the unit-based price matching the checkout currency', () => {
    const usdUnit = createUnitBasedPrice({
      id: 'price_unit_usd',
      price_currency: 'usd',
    })
    const eurUnit = createUnitBasedPrice({
      id: 'price_unit_eur',
      price_currency: 'eur',
    })
    const checkout = createCheckout({
      currency: 'eur',
      product_price: eurUnit,
      prices: { prod_1: [usdUnit, eurUnit] },
    })

    expect(getUnitPrice(checkout)).toBe(eurUnit)
  })

  it('returns null when there is no unit-based price', () => {
    const fixedPrice = createFixedPrice({ id: 'price_fixed' })
    const checkout = createCheckout({
      product_price: fixedPrice,
      prices: { prod_1: [fixedPrice] },
    })

    expect(getUnitPrice(checkout)).toBeNull()
  })
})
