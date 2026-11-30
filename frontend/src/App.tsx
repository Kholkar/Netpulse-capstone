import { useEffect, useState, type FormEvent } from 'react'
import { createOrder, getOrders, getHealth } from './api/orders'
import type { OrderItem, OrderRequest, OrderResponse } from './api/orders'
import './App.css'

function App() {
  const [orders, setOrders] = useState<OrderResponse[]>([])
  const [health, setHealth] = useState<'checking' | 'online' | 'offline'>('checking')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [itemName, setItemName] = useState('Notebook')
  const [quantity, setQuantity] = useState(1)
  const [unitPrice, setUnitPrice] = useState(50)

  async function refreshOrders() {
    setLoading(true)
    setError('')
    try {
      setOrders(await getOrders())
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load orders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void getHealth()
      .then(() => setHealth('online'))
      .catch(() => setHealth('offline'))

    void getOrders()
      .then((loadedOrders) => setOrders(loadedOrders))
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : 'Unable to load orders')
      })
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    const item: OrderItem = { name: itemName, quantity, unit_price: unitPrice }
    const order: OrderRequest = { customer_name: customerName, items: [item] }

    try {
      await createOrder(order)
      setCustomerName('')
      setItemName('Notebook')
      setQuantity(1)
      setUnitPrice(50)
      await refreshOrders()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to create order')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">CommerceHub</p>
          <h1>Order desk</h1>
        </div>
        <div className={`health health-${health}`}>
          <span aria-hidden="true" />
          API {health}
        </div>
      </header>

      <section className="workspace">
        <form className="order-form" onSubmit={handleSubmit}>
          <div className="section-heading">
            <p className="step">01</p>
            <div>
              <p className="eyebrow">New transaction</p>
              <h2>Create an order</h2>
            </div>
          </div>

          <label>
            Customer name
            <input
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Anu"
              minLength={1}
              required
            />
          </label>

          <div className="item-fields">
            <label>
              Item
              <input
                value={itemName}
                onChange={(event) => setItemName(event.target.value)}
                minLength={1}
                required
              />
            </label>
            <label>
              Quantity
              <input
                type="number"
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
                min="1"
                required
              />
            </label>
            <label>
              Unit price
              <input
                type="number"
                value={unitPrice}
                onChange={(event) => setUnitPrice(Number(event.target.value))}
                min="0"
                step="0.01"
                required
              />
            </label>
          </div>

          {error && <p className="error" role="alert">{error}</p>}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create order'}
          </button>
        </form>

        <section className="orders-panel">
          <div className="section-heading">
            <p className="step">02</p>
            <div>
              <p className="eyebrow">Recent activity</p>
              <h2>Orders</h2>
            </div>
            <span className="order-count">{orders.length}</span>
          </div>

          {loading ? (
            <p className="empty-state">Loading orders...</p>
          ) : orders.length === 0 ? (
            <p className="empty-state">No orders yet. Create the first one.</p>
          ) : (
            <div className="order-list">
              {orders.map((order) => (
                <article className="order-row" key={order.order_id}>
                  <div>
                    <p className="order-id">#{String(order.order_id).padStart(3, '0')}</p>
                    <h3>{order.customer_name}</h3>
                  </div>
                  <div className="order-items">
                    {order.items.map((item, index) => (
                      <p key={`${item.name}-${index}`}>
                        {item.quantity} x {item.name}
                      </p>
                    ))}
                  </div>
                  <p className="order-total">${order.total.toFixed(2)}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  )
}

export default App
