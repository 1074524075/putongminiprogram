CREATE TABLE IF NOT EXISTS riders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  name varchar(50) NOT NULL,
  mobile varchar(20) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'active',
  vehicle_type varchar(20),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT riders_status_check CHECK (status IN ('active', 'inactive')),
  CONSTRAINT riders_vehicle_type_check CHECK (vehicle_type IS NULL OR vehicle_type IN ('walk', 'bike', 'ebike', 'car'))
);

CREATE INDEX IF NOT EXISTS idx_riders_mobile ON riders(mobile);
CREATE INDEX IF NOT EXISTS idx_riders_status ON riders(status);

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS assigned_rider_id uuid REFERENCES riders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_at timestamptz,
  ADD COLUMN IF NOT EXISTS delivering_at timestamptz;

ALTER TABLE service_orders
  ADD COLUMN IF NOT EXISTS assigned_rider_id uuid REFERENCES riders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_at timestamptz,
  ADD COLUMN IF NOT EXISTS started_at timestamptz;

CREATE TABLE IF NOT EXISTS delivery_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  biz_type varchar(20) NOT NULL,
  biz_order_id uuid NOT NULL,
  rider_id uuid NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
  action varchar(30) NOT NULL,
  remark varchar(255),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT delivery_logs_biz_type_check CHECK (biz_type IN ('order', 'service_order')),
  CONSTRAINT delivery_logs_action_check CHECK (action IN ('assigned', 'accepted', 'delivering', 'delivered', 'started_service', 'completed', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS idx_delivery_logs_biz ON delivery_logs(biz_type, biz_order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_logs_rider_created ON delivery_logs(rider_id, created_at DESC);
