'use client'

import type { Client, schemas } from '@polar-sh/client'
import { useCallback, useState } from 'react'

import { createSSEListener } from '../utils/sse'

export const useCheckoutFulfillmentListener = (
  client: Client,
  checkout: schemas['CheckoutPublic'],
  maxWaitingTimeMs: number = 15000,
): [() => Promise<void>, string | null] => {
  const [fulfillmentLabel, setFulfillmentLabel] = useState<string | null>(null)

  const fulfillmentListener = useCallback(async () => {
    return await new Promise<void>((resolve, reject) => {
      const url = `${client.baseUrl}/v1/checkouts/client/${checkout.client_secret}/stream`
      const [checkoutEvents, listen] = createSSEListener(url)
      const controller = listen()

      let checkoutSuccessful = false
      let orderCreated = false
      let webhookEventDelivered = false
      let timeoutId: ReturnType<typeof setTimeout> | undefined

      const cleanup = () => {
        if (timeoutId !== undefined) {
          clearTimeout(timeoutId)
          timeoutId = undefined
        }
        checkoutEvents.off('checkout.updated', checkoutUpdatedListener)
        checkoutEvents.off('checkout.order_created', orderCreatedListener)
        checkoutEvents.off(
          'checkout.webhook_event_delivered',
          webhookEventDeliveredListener,
        )
        controller.abort()
      }

      const checkResolution = () => {
        if (checkoutSuccessful && orderCreated) {
          setFulfillmentLabel(
            `Waiting confirmation from ${checkout.organization.name} `,
          )
        }
        if (checkoutSuccessful && orderCreated && webhookEventDelivered) {
          cleanup()
          resolve()
        }
      }

      const checkoutUpdatedListener = (data?: {
        status?: schemas['CheckoutStatus']
      }) => {
        if (data?.status === 'succeeded') {
          checkoutSuccessful = true
          setFulfillmentLabel('Payment successful! Processing order...')
          checkoutEvents.off('checkout.updated', checkoutUpdatedListener)
          checkResolution()
        }
      }
      checkoutEvents.on('checkout.updated', checkoutUpdatedListener)

      const orderCreatedListener = () => {
        orderCreated = true
        checkoutEvents.off('checkout.order_created', orderCreatedListener)
        checkResolution()
      }
      checkoutEvents.on('checkout.order_created', orderCreatedListener)

      const webhookEventDeliveredListener = (data?: {
        status?: schemas['CheckoutStatus']
      }) => {
        if (data?.status === 'succeeded') {
          webhookEventDelivered = true
          checkoutEvents.off(
            'checkout.webhook_event_delivered',
            webhookEventDeliveredListener,
          )
          checkResolution()
        }
      }
      checkoutEvents.on(
        'checkout.webhook_event_delivered',
        webhookEventDeliveredListener,
      )

      // Set a timeout to abort the listener if it takes too long
      timeoutId = setTimeout(() => {
        cleanup()
        reject()
      }, maxWaitingTimeMs)
    })
  }, [client, checkout, maxWaitingTimeMs])

  return [fulfillmentListener, fulfillmentLabel]
}
