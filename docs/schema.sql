BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wx_openid varchar(64) NOT NULL UNIQUE,
  wx_unionid varchar(64),
  mobile varchar(20),
  status varchar(20) NOT NULL DEFAULT 'active',
  source varchar(20) NOT NULL DEFAULT 'wechat_miniprogram',
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_status_check CHECK (status IN ('active', 'disabled', 'deleted'))
);

CREATE INDEX IF NOT EXISTS idx_users_mobile ON users(mobile);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  nickname varchar(80),
  avatar_url text,
  gender smallint NOT NULL DEFAULT 0,
  city varchar(50),
  province varchar(50),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_profiles_gender_check CHECK (gender IN (0, 1, 2))
);

CREATE TABLE IF NOT EXISTS user_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_name varchar(50) NOT NULL,
  mobile varchar(20) NOT NULL,
  region_text varchar(120),
  address_detail varchar(255) NOT NULL,
  tag varchar(20) NOT NULL DEFAULT '家',
  is_default boolean NOT NULL DEFAULT false,
  latitude numeric(10, 6),
  longitude numeric(10, 6),
  status varchar(20) NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_addresses_status_check CHECK (status IN ('active', 'deleted'))
);

CREATE INDEX IF NOT EXISTS idx_user_addresses_user_id ON user_addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_user_addresses_user_default ON user_addresses(user_id, is_default);

CREATE TABLE IF NOT EXISTS product_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(50) NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  status varchar(20) NOT NULL DEFAULT 'enabled',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_categories_status_check CHECK (status IN ('enabled', 'disabled'))
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES product_categories(id) ON DELETE RESTRICT,
  name varchar(120) NOT NULL,
  subtitle varchar(255),
  cover_url text,
  description text,
  unit varchar(20),
  status varchar(20) NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT products_status_check CHECK (status IN ('draft', 'on_sale', 'off_sale'))
);

CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);

CREATE TABLE IF NOT EXISTS product_skus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku_name varchar(120) NOT NULL,
  price numeric(10, 2) NOT NULL DEFAULT 0,
  original_price numeric(10, 2),
  stock integer NOT NULL DEFAULT 0,
  weight numeric(10, 2),
  status varchar(20) NOT NULL DEFAULT 'enabled',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_skus_status_check CHECK (status IN ('enabled', 'disabled')),
  CONSTRAINT product_skus_price_check CHECK (price >= 0),
  CONSTRAINT product_skus_stock_check CHECK (stock >= 0)
);

CREATE INDEX IF NOT EXISTS idx_product_skus_product_id ON product_skus(product_id);

CREATE TABLE IF NOT EXISTS coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  coupon_type varchar(20) NOT NULL,
  threshold_amount numeric(10, 2) NOT NULL DEFAULT 0,
  discount_amount numeric(10, 2) NOT NULL DEFAULT 0,
  discount_rate numeric(5, 2),
  valid_from timestamptz,
  valid_to timestamptz,
  total_count integer NOT NULL DEFAULT 0,
  per_user_limit integer NOT NULL DEFAULT 1,
  applicable_scope varchar(30) NOT NULL DEFAULT 'all',
  status varchar(20) NOT NULL DEFAULT 'enabled',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT coupons_type_check CHECK (coupon_type IN ('cash', 'discount')),
  CONSTRAINT coupons_scope_check CHECK (applicable_scope IN ('all', 'product', 'service')),
  CONSTRAINT coupons_status_check CHECK (status IN ('enabled', 'disabled'))
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no varchar(32) NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  address_id uuid REFERENCES user_addresses(id) ON DELETE SET NULL,
  assigned_rider_id uuid REFERENCES riders(id) ON DELETE SET NULL,
  status varchar(30) NOT NULL DEFAULT 'pending_payment',
  goods_amount numeric(10, 2) NOT NULL DEFAULT 0,
  delivery_fee numeric(10, 2) NOT NULL DEFAULT 0,
  discount_amount numeric(10, 2) NOT NULL DEFAULT 0,
  payable_amount numeric(10, 2) NOT NULL DEFAULT 0,
  paid_amount numeric(10, 2) NOT NULL DEFAULT 0,
  coupon_id uuid REFERENCES coupons(id) ON DELETE SET NULL,
  remark varchar(300),
  expected_delivery_at timestamptz,
  paid_at timestamptz,
  assigned_at timestamptz,
  delivering_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orders_status_check CHECK (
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
  )
);

CREATE INDEX IF NOT EXISTS idx_orders_user_created_at ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  sku_id uuid REFERENCES product_skus(id) ON DELETE SET NULL,
  product_name varchar(120) NOT NULL,
  sku_name varchar(120),
  unit_price numeric(10, 2) NOT NULL DEFAULT 0,
  quantity integer NOT NULL DEFAULT 1,
  total_amount numeric(10, 2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT order_items_quantity_check CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

CREATE TABLE IF NOT EXISTS service_order_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(30) NOT NULL UNIQUE,
  name varchar(50) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'enabled',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT service_order_types_status_check CHECK (status IN ('enabled', 'disabled'))
);

CREATE TABLE IF NOT EXISTS service_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no varchar(32) NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  assigned_rider_id uuid REFERENCES riders(id) ON DELETE SET NULL,
  service_type_code varchar(30) NOT NULL,
  community varchar(255) NOT NULL,
  building varchar(120),
  pickup_point varchar(255),
  pickup_code varchar(100),
  dropoff_hint varchar(255),
  order_info text,
  trash_type varchar(255),
  time_slot varchar(120),
  contact_phone varchar(20) NOT NULL,
  remark text,
  status varchar(30) NOT NULL DEFAULT 'pending_payment',
  fee_amount numeric(10, 2) NOT NULL DEFAULT 0,
  paid_amount numeric(10, 2) NOT NULL DEFAULT 0,
  paid_at timestamptz,
  accepted_at timestamptz,
  assigned_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT service_orders_status_check CHECK (
    status IN (
      'pending_payment',
      'paid',
      'pending_accept',
      'accepted',
      'processing',
      'completed',
      'cancelled',
      'refund_pending',
      'refunded'
    )
  ),
  CONSTRAINT service_orders_type_check CHECK (
    service_type_code IN ('express', 'food', 'trash')
  )
);

CREATE INDEX IF NOT EXISTS idx_service_orders_user_created_at ON service_orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_orders_type ON service_orders(service_type_code);
CREATE INDEX IF NOT EXISTS idx_service_orders_status ON service_orders(status);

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

CREATE TABLE IF NOT EXISTS user_coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  coupon_id uuid NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
  source varchar(30) NOT NULL DEFAULT 'claimed',
  status varchar(20) NOT NULL DEFAULT 'unused',
  used_order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  used_service_order_id uuid REFERENCES service_orders(id) ON DELETE SET NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  used_at timestamptz,
  expired_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_coupons_source_check CHECK (source IN ('claimed', 'system_grant')),
  CONSTRAINT user_coupons_status_check CHECK (status IN ('unused', 'used', 'expired'))
);

CREATE INDEX IF NOT EXISTS idx_user_coupons_user_status ON user_coupons(user_id, status);
CREATE INDEX IF NOT EXISTS idx_user_coupons_coupon_id ON user_coupons(coupon_id);

CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_no varchar(32) NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  related_order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  related_service_order_id uuid REFERENCES service_orders(id) ON DELETE SET NULL,
  category varchar(30) NOT NULL,
  title varchar(120) NOT NULL,
  content text NOT NULL,
  contact_mobile varchar(20),
  status varchar(20) NOT NULL DEFAULT 'open',
  handled_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  CONSTRAINT support_tickets_category_check CHECK (category IN ('refund', 'delay', 'damage', 'other')),
  CONSTRAINT support_tickets_status_check CHECK (status IN ('open', 'processing', 'closed'))
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id ON support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  biz_type varchar(30) NOT NULL,
  title varchar(120) NOT NULL,
  content text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  related_order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  related_service_order_id uuid REFERENCES service_orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  CONSTRAINT notifications_biz_type_check CHECK (biz_type IN ('order', 'service_order', 'activity', 'system'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read_created ON notifications(user_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pay_no varchar(32) NOT NULL UNIQUE,
  biz_type varchar(30) NOT NULL,
  biz_order_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  pay_channel varchar(30) NOT NULL DEFAULT 'wechat_pay',
  amount numeric(10, 2) NOT NULL DEFAULT 0,
  status varchar(20) NOT NULL DEFAULT 'pending',
  third_party_trade_no varchar(64),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payments_biz_type_check CHECK (biz_type IN ('order', 'service_order')),
  CONSTRAINT payments_status_check CHECK (status IN ('pending', 'paid', 'failed', 'closed'))
);

CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_biz ON payments(biz_type, biz_order_id);

CREATE TABLE IF NOT EXISTS refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  refund_no varchar(32) NOT NULL UNIQUE,
  biz_type varchar(30) NOT NULL,
  biz_order_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  refund_amount numeric(10, 2) NOT NULL DEFAULT 0,
  reason varchar(255),
  status varchar(20) NOT NULL DEFAULT 'pending',
  applied_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT refunds_biz_type_check CHECK (biz_type IN ('order', 'service_order')),
  CONSTRAINT refunds_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'completed'))
);

CREATE INDEX IF NOT EXISTS idx_refunds_user_id ON refunds(user_id);
CREATE INDEX IF NOT EXISTS idx_refunds_biz ON refunds(biz_type, biz_order_id);

CREATE TABLE IF NOT EXISTS inventory_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_id uuid NOT NULL REFERENCES product_skus(id) ON DELETE RESTRICT,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  biz_type varchar(30) NOT NULL,
  biz_id uuid,
  change_qty integer NOT NULL,
  before_stock integer NOT NULL,
  after_stock integer NOT NULL,
  operator_type varchar(20) NOT NULL,
  operator_id uuid,
  remark varchar(255),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_logs_biz_type_check CHECK (biz_type IN ('payment_deduct', 'refund_restore', 'admin_adjust', 'admin_create')),
  CONSTRAINT inventory_logs_operator_type_check CHECK (operator_type IN ('system', 'admin', 'user'))
);

CREATE INDEX IF NOT EXISTS idx_inventory_logs_biz ON inventory_logs(biz_type, biz_id);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_product_created ON inventory_logs(product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_sku_created ON inventory_logs(sku_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_status_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status varchar(30),
  to_status varchar(30) NOT NULL,
  operator_type varchar(20) NOT NULL,
  operator_id uuid,
  remark varchar(255),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_status_logs_order_id ON order_status_logs(order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS service_order_status_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_order_id uuid NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  from_status varchar(30),
  to_status varchar(30) NOT NULL,
  operator_type varchar(20) NOT NULL,
  operator_id uuid,
  remark varchar(255),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_order_status_logs_order_id ON service_order_status_logs(service_order_id, created_at DESC);

INSERT INTO service_order_types (code, name, status, sort_order)
VALUES
  ('express', '帮取快递', 'enabled', 10),
  ('food', '帮取外卖', 'enabled', 20),
  ('trash', '帮扔垃圾', 'enabled', 30)
ON CONFLICT (code) DO NOTHING;

COMMIT;
