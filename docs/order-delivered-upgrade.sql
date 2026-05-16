BEGIN;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders
ADD CONSTRAINT orders_status_check CHECK (
  status IN (
    'pending_payment',
    'paid',
    'accepted',
    'picking',
    'delivering',
    'delivered',
    'completed',
    'cancelled',
    'refund_pending',
    'refunded'
  )
);

ALTER TABLE delivery_logs DROP CONSTRAINT IF EXISTS delivery_logs_action_check;

ALTER TABLE delivery_logs
ADD CONSTRAINT delivery_logs_action_check CHECK (
  action IN (
    'assigned',
    'accepted',
    'delivering',
    'delivered',
    'started_service',
    'completed',
    'cancelled'
  )
);

COMMIT;
