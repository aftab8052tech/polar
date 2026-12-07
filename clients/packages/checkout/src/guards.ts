import type { schemas } from '@polar-sh/client'

interface ProductCheckoutMixin {
  product_id: string
  product: schemas['CheckoutProduct']
  product_price: schemas['ProductPrice']
  prices: { [k: string]: schemas['ProductPrice'][] }
}

export type ProductCheckoutPublic = schemas['CheckoutPublic'] &
  ProductCheckoutMixin

export const hasProductCheckout = (
  checkout: schemas['CheckoutPublic'],
): checkout is ProductCheckoutPublic => {
  return checkout.product !== null && checkout.prices !== null
}

const findProductPrice = <T extends schemas['ProductPrice']>(
  checkout: schemas['CheckoutPublic'],
  amountType: T['amount_type'],
): T | null => {
  if (!checkout.product || !checkout.prices || !checkout.currency) {
    return null
  }

  const prices = checkout.prices[checkout.product.id]

  if (!prices) {
    return null
  }

  const targetCurrency = checkout.currency.toLowerCase()

  return (
    prices
      .filter((price) => price.price_currency.toLowerCase() === targetCurrency)
      .find((price): price is T => price.amount_type === amountType) ?? null
  )
}

export const getSeatPrice = (
  checkout: schemas['CheckoutPublic'],
): schemas['ProductPriceSeatBased'] | null =>
  findProductPrice<schemas['ProductPriceSeatBased']>(checkout, 'seat_based')

export const getUnitPrice = (
  checkout: schemas['CheckoutPublic'],
): schemas['ProductPriceUnitBased'] | null =>
  findProductPrice<schemas['ProductPriceUnitBased']>(checkout, 'unit_based')

export const getFixedPrice = (
  checkout: schemas['CheckoutPublic'],
): schemas['ProductPriceFixed'] | null =>
  findProductPrice<schemas['ProductPriceFixed']>(checkout, 'fixed')
