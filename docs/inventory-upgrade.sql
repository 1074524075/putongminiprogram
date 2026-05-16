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
