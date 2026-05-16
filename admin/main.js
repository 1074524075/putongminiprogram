const buttons = document.querySelectorAll('.nav-item')
const panels = document.querySelectorAll('.panel')
const API_BASE_URL = `${window.location.origin}/api/admin`
const LIVE_REFRESH_INTERVAL = 3000
const SLOW_REFRESH_INTERVAL = 10000
let productCategories = []
let productItems = []
let currentEditingSkuId = ''
let inventoryLogItems = []
let riderItems = []
let loginUserItems = []
let liveRefreshTimer = null
let slowRefreshTimer = null
let refreshInFlight = false

for (const button of buttons) {
  button.addEventListener('click', () => {
    const target = button.dataset.panel
    for (const item of buttons) {
      item.classList.toggle('nav-item--active', item === button)
    }
    for (const panel of panels) {
      panel.classList.toggle('panel--active', panel.id === `panel-${target}`)
    }
  })
}

function setStatus(text) {
  const target = document.getElementById('statusBar')
  if (target) {
    target.textContent = text
  }
}

function setAutoRefreshText(text) {
  const target = document.getElementById('autoRefreshText')
  if (target) {
    target.textContent = text
  }
}

function setFormResult(text, type = '') {
  const target = document.getElementById('formResult')
  if (!target) {
    return
  }
  target.textContent = text
  target.className = 'form-result'
  if (type) {
    target.classList.add(`form-result--${type}`)
  }
}

function setRiderFormResult(text, type = '') {
  const target = document.getElementById('riderFormResult')
  if (!target) {
    return
  }
  target.textContent = text
  target.className = 'form-result'
  if (type) {
    target.classList.add(`form-result--${type}`)
  }
}

function setInputValue(id, value) {
  const element = document.getElementById(id)
  if (!element) {
    return
  }
  element.value = value
  element.setAttribute('value', value)
}

function renderImagePreview(url) {
  const target = document.getElementById('imagePreview')
  if (!target) {
    return
  }
  if (!url) {
    target.innerHTML = '<div class="image-preview__empty">上传后会在这里预览封面图</div>'
    return
  }
  target.innerHTML = `<img src="${url}" alt="商品封面图预览" />`
}

function renderUploadUrl(url) {
  const target = document.getElementById('uploadUrlText')
  if (!target) {
    return
  }
  if (!url) {
    target.textContent = '当前未生成封面图链接'
    return
  }
  target.innerHTML = `当前封面图链接：<a href="${url}" target="_blank" rel="noreferrer">${url}</a>`
}

function buildDefaultSkuName(unit) {
  const normalizedUnit = (unit || '').trim()
  return normalizedUnit ? `默认规格（${normalizedUnit}）` : '默认规格'
}

function syncDefaultSkuHint() {
  const unit = document.getElementById('productUnit')?.value || ''
  const target = document.getElementById('defaultSkuHint')
  if (!target) {
    return
  }
  target.textContent = `当前会自动生成：${buildDefaultSkuName(unit)}`
}

function renderEmptyRow(colspan, text) {
  return `<tr class="empty-row"><td colspan="${colspan}">${text}</td></tr>`
}

function renderRows(targetId, rows, columns) {
  const target = document.getElementById(targetId)
  if (!target) {
    return
  }
  target.innerHTML = rows.length ? rows.join('') : renderEmptyRow(columns, '暂无数据')
}

async function request(path) {
  const res = await fetch(`${API_BASE_URL}${path}`)
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`)
  }
  return res.json()
}

async function requestJson(path, method, data) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message = Array.isArray(json?.message) ? json.message.join('; ') : json?.message || `HTTP ${res.status}`
    throw new Error(message)
  }
  return json
}

function formatBizTypeLabel(value) {
  if (value === 'payment_deduct') {
    return '支付扣减'
  }
  if (value === 'refund_restore') {
    return '退款回补'
  }
  if (value === 'admin_adjust') {
    return '后台调整'
  }
  if (value === 'admin_create') {
    return '后台建档'
  }
  return value || '未知'
}

function formatOrderStatus(status) {
  if (status === 'pending_payment') {
    return '待支付'
  }
  if (status === 'paid') {
    return '待接单'
  }
  if (status === 'accepted') {
    return '已接单'
  }
  if (status === 'pending_accept') {
    return '待接单'
  }
  if (status === 'processing') {
    return '处理中'
  }
  if (status === 'picking') {
    return '采购中'
  }
  if (status === 'delivering') {
    return '配送中'
  }
  if (status === 'delivered') {
    return '已送达'
  }
  if (status === 'completed') {
    return '已完成'
  }
  if (status === 'cancelled') {
    return '已取消'
  }
  if (status === 'refund_pending') {
    return '退款处理中'
  }
  if (status === 'refunded') {
    return '已退款'
  }
  return status || '未知状态'
}

function formatStoreAdminStatus(status, assignedRiderId) {
  if (status === 'pending_payment') {
    return '待支付'
  }
  if (status === 'paid') {
    return assignedRiderId ? '待骑手接单' : '待派单'
  }
  return formatOrderStatus(status)
}

function formatInventoryChangeQty(value) {
  const amount = Number(value || 0)
  if (amount >= 0) {
    return `+${amount}`
  }
  return String(amount)
}

async function uploadFile(file, folder = 'products') {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder)
  const res = await fetch(`${API_BASE_URL}/uploads/image`, {
    method: 'POST',
    body: formData,
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message = Array.isArray(json?.message) ? json.message.join('; ') : json?.message || `HTTP ${res.status}`
    throw new Error(message)
  }
  return json
}

function fillCategoryOptions() {
  const select = document.getElementById('productCategory')
  if (!select) {
    return
  }
  select.innerHTML = productCategories
    .map((item) => `<option value="${item.id}">${item.name}</option>`)
    .join('')
}

function resetProductForm() {
  const form = document.getElementById('productForm')
  if (!(form instanceof HTMLFormElement)) {
    return
  }
  form.reset()
  const productId = document.getElementById('productId')
  if (productId) {
    productId.value = ''
  }
  const sortOrder = document.getElementById('productSortOrder')
  if (sortOrder) {
    sortOrder.value = '0'
  }
  setInputValue('productPrice', '')
  setInputValue('productOriginalPrice', '')
  setInputValue('productStock', '0')
  currentEditingSkuId = ''
  const uploadHint = document.getElementById('uploadHint')
  if (uploadHint) {
    uploadHint.textContent = '支持本地图片上传，当前先保存到 backend/uploads，后续可切换到 OSS / S3。'
  }
  renderUploadUrl('')
  renderImagePreview('')
  syncDefaultSkuHint()
  setFormResult('商品保存后会在这里显示保存结果。')
}

function collectProductFormData() {
  const unit = document.getElementById('productUnit')?.value?.trim() || ''

  return {
    categoryId: document.getElementById('productCategory')?.value || '',
    name: document.getElementById('productName')?.value?.trim() || '',
    subtitle: document.getElementById('productSubtitle')?.value?.trim() || '',
    description: document.getElementById('productDescription')?.value?.trim() || '',
    coverUrl: document.getElementById('productCoverUrl')?.value?.trim() || '',
    unit,
    sortOrder: Number(document.getElementById('productSortOrder')?.value || 0),
    skus: [
      {
        id: currentEditingSkuId || undefined,
        skuName: buildDefaultSkuName(unit),
        price: document.getElementById('productPrice')?.value?.trim() || '0',
        originalPrice: document.getElementById('productOriginalPrice')?.value?.trim() || undefined,
        stock: Number(document.getElementById('productStock')?.value || 0),
      },
    ],
  }
}

function validateProductPayload(payload) {
  if (!payload.name) {
    return '商品名称必填'
  }
  if (!payload.categoryId) {
    return '商品分类必填'
  }
  if (!payload.unit) {
    return '商品单位必填'
  }
  if (!payload.coverUrl) {
    return '请先上传或填写商品封面图'
  }
  if (!payload.description) {
    return '商品描述必填'
  }
  const sku = payload.skus[0]
  if (!sku.price || Number(sku.price) <= 0) {
    return '商品售价必须大于 0'
  }
  if (Number(sku.stock) < 0) {
    return '商品库存不能小于 0'
  }
  if (sku.originalPrice && Number(sku.originalPrice) < Number(sku.price)) {
    return '商品原价不能低于售价'
  }
  return ''
}

function formatProductStatus(status) {
  if (status === 'on_sale') {
    return '已上架'
  }
  if (status === 'off_sale') {
    return '已下架'
  }
  if (status === 'draft') {
    return '草稿'
  }
  return status || '未知状态'
}

function formatRiderStatus(status) {
  if (status === 'active') {
    return '启用'
  }
  if (status === 'inactive') {
    return '停用'
  }
  return status || '未知状态'
}

function renderRiderOptions(selectedId = '') {
  const base = ['<option value="">未派单</option>']
  return base.concat(
    riderItems
      .filter((item) => item.status === 'active')
      .map((item) => `<option value="${item.id}" ${item.id === selectedId ? 'selected' : ''}>${item.name}</option>`),
  ).join('')
}

function getStoreOrderActions(status) {
  if (status === 'paid') {
    return [{ label: '接单', nextStatus: 'accepted' }, { label: '取消订单', nextStatus: 'cancelled' }]
  }
  if (status === 'accepted') {
    return [{ label: '配送中', nextStatus: 'delivering' }, { label: '取消订单', nextStatus: 'cancelled' }]
  }
  if (status === 'delivering') {
    return [{ label: '已送达', nextStatus: 'delivered' }, { label: '取消订单', nextStatus: 'cancelled' }]
  }
  if (status === 'delivered') {
    return [{ label: '已完成', nextStatus: 'completed' }]
  }
  return []
}

function getServiceOrderActions(status) {
  if (status === 'paid') {
    return [{ label: '接单', nextStatus: 'accepted' }, { label: '取消订单', nextStatus: 'cancelled' }]
  }
  if (status === 'accepted') {
    return [{ label: '处理中', nextStatus: 'processing' }, { label: '取消订单', nextStatus: 'cancelled' }]
  }
  if (status === 'processing') {
    return [{ label: '已完成', nextStatus: 'completed' }]
  }
  return []
}

function fillProductForm(item) {
  const productId = document.getElementById('productId')
  if (productId) {
    productId.value = item.id
  }
  setInputValue('productName', item.name || '')
  setInputValue('productSubtitle', item.subtitle || '')
  setInputValue('productDescription', item.description || '')
  setInputValue('productCoverUrl', item.coverUrl || '')
  setInputValue('productUnit', item.unit || '')
  setInputValue('productSortOrder', String(item.sortOrder || 0))
  setInputValue('productPrice', item.skus?.[0]?.price != null ? String(item.skus[0].price) : '')
  setInputValue(
    'productOriginalPrice',
    item.skus?.[0]?.originalPrice != null ? String(item.skus[0].originalPrice) : '',
  )
  setInputValue('productStock', item.skus?.[0]?.stock != null ? String(item.skus[0].stock) : '0')
  currentEditingSkuId = item.skus?.[0]?.id || ''
  const categorySelect = document.getElementById('productCategory')
  if (categorySelect) {
    categorySelect.value = item.categoryId || ''
  }
  renderUploadUrl(item.coverUrl || '')
  renderImagePreview(item.coverUrl || '')
  syncDefaultSkuHint()
}

function resetRiderForm() {
  const form = document.getElementById('riderForm')
  if (!(form instanceof HTMLFormElement)) {
    return
  }
  form.reset()
  setInputValue('riderId', '')
  setInputValue('riderUserId', '')
  setInputValue('riderStatus', 'active')
  renderLoginUserSummary(null)
  setRiderFormResult('配送员保存后会在这里显示结果。')
}

function fillRiderForm(item) {
  setInputValue('riderId', item.id || '')
  setInputValue('riderName', item.name || '')
  setInputValue('riderMobile', item.mobile || '')
  setInputValue('riderUserId', item.userId || '')
  setInputValue('riderStatus', item.status || 'active')
  setInputValue('riderNotes', item.notes || '')
  const loginUserSelect = document.getElementById('riderLoginUserSelect')
  if (loginUserSelect) {
    loginUserSelect.value = item.userId || ''
  }
  const selectedUser = loginUserItems.find((user) => user.id === item.userId)
  renderLoginUserSummary(
    selectedUser || (item.userId
      ? {
          id: item.userId,
          label: item.userLabel || item.userId,
          mobile: item.mobile || '',
          lastLoginAtText: item.userLastLoginAtText || '',
        }
      : null),
  )
}

function collectRiderFormData() {
  return {
    name: document.getElementById('riderName')?.value?.trim() || '',
    mobile: document.getElementById('riderMobile')?.value?.trim() || '',
    userId: document.getElementById('riderUserId')?.value?.trim() || undefined,
    status: document.getElementById('riderStatus')?.value || 'active',
    notes: document.getElementById('riderNotes')?.value?.trim() || undefined,
  }
}

function validateRiderPayload(payload) {
  if (!payload.name) {
    return '配送员姓名必填'
  }
  if (!payload.mobile) {
    return '配送员手机号必填'
  }
  return ''
}

function bindProductActions() {
  document.querySelectorAll('[data-action="edit-product"]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.id
      const item = productItems.find((row) => row.id === id)
      if (!item) {
        return
      }
      fillProductForm(item)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  })

  document.querySelectorAll('[data-action="toggle-product-status"]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = button.dataset.id
      const status = button.dataset.status
      if (!id || !status) {
        return
      }
      try {
        await requestJson(`/products/${id}/status`, 'PATCH', { status })
        await loadProducts()
        setStatus('商品状态已更新')
      } catch (error) {
        const message = error instanceof Error ? error.message : '更新失败'
        setStatus(`商品状态更新失败：${message}`)
      }
    })
  })
}

function bindRiderActions() {
  document.querySelectorAll('[data-action="edit-rider"]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.id
      const item = riderItems.find((row) => row.id === id)
      if (!item) {
        return
      }
      fillRiderForm(item)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  })
}

function renderLoginUserOptions() {
  const select = document.getElementById('riderLoginUserSelect')
  if (!select) {
    return
  }
  select.innerHTML = ['<option value="">请选择已登录用户</option>']
    .concat(
      loginUserItems.map((item) => {
        const extra = [item.mobile || '未留手机号', item.lastLoginAtText ? `最近登录 ${item.lastLoginAtText}` : '']
          .filter(Boolean)
          .join(' · ')
        return `<option value="${item.id}">${item.label}${extra ? `｜${extra}` : ''}</option>`
      }),
    )
    .join('')
}

function renderLoginUserSummary(item) {
  const target = document.getElementById('riderLoginUserSummary')
  if (!target) {
    return
  }
  if (!item) {
    target.textContent = '未选择已登录用户，可手动填写配送员资料。'
    return
  }
  const parts = [
    `已选择：${item.label || item.id}`,
    item.mobile ? `手机号：${item.mobile}` : '',
    item.lastLoginAtText ? `最近登录：${item.lastLoginAtText}` : '',
  ].filter(Boolean)
  target.textContent = parts.join(' ｜ ')
}

function applySelectedLoginUser(userId) {
  const item = loginUserItems.find((row) => row.id === userId) || null
  setInputValue('riderUserId', item?.id || '')
  if (!item) {
    renderLoginUserSummary(null)
    return
  }
  if (item.mobile) {
    setInputValue('riderMobile', item.mobile)
  }
  if (item.nickname) {
    setInputValue('riderName', item.nickname)
  } else if (!document.getElementById('riderName')?.value?.trim()) {
    setInputValue('riderName', item.mobile || item.label || '')
  }
  renderLoginUserSummary(item)
}

function autoPickLoginUserIfNeeded() {
  if (loginUserItems.length !== 1) {
    return false
  }
  const item = loginUserItems[0]
  const select = document.getElementById('riderLoginUserSelect')
  if (select) {
    select.value = item.id
  }
  applySelectedLoginUser(item.id)
  return true
}

function bindStoreOrderActions() {
  document.querySelectorAll('[data-action="assign-store-order-rider"]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = button.dataset.id
      const select = document.querySelector(`[data-assign-select="store-${id}"]`)
      const riderId = select?.value || ''
      if (!id) {
        return
      }
      try {
        await requestJson(`/orders/${id}/assign-rider`, 'PATCH', { riderId })
        await Promise.all([loadStoreOrders(), loadDashboard()])
        setStatus(riderId ? '帮买订单已派单' : '帮买订单已取消派单')
      } catch (error) {
        const message = error instanceof Error ? error.message : '派单失败'
        setStatus(`帮买订单派单失败：${message}`)
      }
    })
  })

  document.querySelectorAll('[data-action="update-store-order-status"]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = button.dataset.id
      const nextStatus = button.dataset.status
      const label = button.dataset.label || '更新状态'
      if (!id || !nextStatus) {
        return
      }
      const confirmed = window.confirm(`确认执行“${label}”吗？`)
      if (!confirmed) {
        return
      }
      try {
        await requestJson(`/orders/${id}/status`, 'PATCH', { nextStatus })
        await Promise.all([loadStoreOrders(), loadDashboard()])
        setStatus(`帮买订单已更新为：${label}`)
      } catch (error) {
        const message = error instanceof Error ? error.message : '更新失败'
        setStatus(`帮买订单更新失败：${message}`)
      }
    })
  })

  document.querySelectorAll('[data-action="refund-store-order"]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = button.dataset.id
      const restockMode = button.dataset.restock === 'false' ? false : true
      if (!id) {
        return
      }
      const confirmed = window.confirm(
        restockMode
          ? '确认将该帮买订单标记为已退款，并回补对应库存吗？'
          : '确认将该帮买订单标记为已退款，但不回补库存吗？',
      )
      if (!confirmed) {
        return
      }
      try {
        await requestJson(`/orders/${id}/complete-refund`, 'PATCH', {
          reason: restockMode ? '后台本地操作退款回补库存' : '后台本地操作退款且不回补库存',
          restock: restockMode,
        })
        await Promise.all([loadStoreOrders(), loadInventoryLogs(), loadDashboard()])
        setStatus(restockMode ? '订单已退款，库存已回补' : '订单已退款，库存未回补')
      } catch (error) {
        const message = error instanceof Error ? error.message : '退款失败'
        setStatus(`退款失败：${message}`)
      }
    })
  })
}

function bindServiceOrderActions() {
  document.querySelectorAll('[data-action="assign-service-order-rider"]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = button.dataset.id
      const select = document.querySelector(`[data-assign-select="service-${id}"]`)
      const riderId = select?.value || ''
      if (!id) {
        return
      }
      try {
        await requestJson(`/service-orders/${id}/assign-rider`, 'PATCH', { riderId })
        await Promise.all([loadServiceOrders(), loadDashboard()])
        setStatus(riderId ? '服务订单已派单' : '服务订单已取消派单')
      } catch (error) {
        const message = error instanceof Error ? error.message : '派单失败'
        setStatus(`服务订单派单失败：${message}`)
      }
    })
  })

  document.querySelectorAll('[data-action="update-service-order-status"]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = button.dataset.id
      const nextStatus = button.dataset.status
      const label = button.dataset.label || '更新状态'
      if (!id || !nextStatus) {
        return
      }
      const confirmed = window.confirm(`确认执行“${label}”吗？`)
      if (!confirmed) {
        return
      }
      try {
        await requestJson(`/service-orders/${id}/status`, 'PATCH', { nextStatus })
        await Promise.all([loadServiceOrders(), loadDashboard()])
        setStatus(`服务订单已更新为：${label}`)
      } catch (error) {
        const message = error instanceof Error ? error.message : '更新失败'
        setStatus(`服务订单更新失败：${message}`)
      }
    })
  })
}

async function loadDashboard() {
  const res = await request('/dashboard')
  const stats = Array.isArray(res?.item?.stats) ? res.item.stats : []
  const recentOrders = Array.isArray(res?.item?.recentOrders) ? res.item.recentOrders : []

  const statsTarget = document.getElementById('dashboardStats')
  if (statsTarget) {
    statsTarget.innerHTML = stats
      .map((item) => `
        <div class="card stat-card">
          <span class="stat-label">${item.label}</span>
          <strong class="stat-value">${item.value}</strong>
        </div>
      `)
      .join('')
  }

  renderRows(
    'dashboardRecentOrders',
    recentOrders.map((item) => `
      <tr>
        <td>${item.orderNo}</td>
        <td>${item.bizType === 'service' ? '服务' : '帮买'}</td>
        <td>${item.title}</td>
        <td>${formatStoreAdminStatus(item.status, item.assignedRiderId)}</td>
        <td>¥${Number(item.amount || 0).toFixed(2)}</td>
        <td>${item.createdAtText}</td>
      </tr>
    `),
    6,
  )
}

async function loadProducts() {
  const res = await request('/products')
  const items = Array.isArray(res?.items) ? res.items : []
  productItems = items
  renderRows(
    'productsTable',
    items.map((item) => `
      <tr>
        <td>${item.name}</td>
        <td>${item.categoryName}</td>
        <td>${formatProductStatus(item.status)}</td>
        <td>${item.priceText}</td>
        <td>${item.stock}</td>
        <td>${item.skuCount}</td>
        <td>${item.createdAtText}</td>
        <td>
          <div class="table-action-group">
            <button class="table-button" data-action="edit-product" data-id="${item.id}" type="button">编辑</button>
            <button
              class="table-button"
              data-action="toggle-product-status"
              data-id="${item.id}"
              data-status="${item.status === 'on_sale' ? 'off_sale' : 'on_sale'}"
              type="button"
            >${item.status === 'on_sale' ? '下架' : '上架'}</button>
          </div>
        </td>
      </tr>
    `),
    8,
  )
  bindProductActions()
}

async function loadProductCategories() {
  const res = await request('/product-categories')
  productCategories = Array.isArray(res?.items) ? res.items : []
  fillCategoryOptions()
  renderUploadUrl(document.getElementById('productCoverUrl')?.value || '')
  renderImagePreview(document.getElementById('productCoverUrl')?.value || '')
  syncDefaultSkuHint()
}

async function loadStoreOrders() {
  const res = await request('/orders')
  const items = Array.isArray(res?.items) ? res.items : []
  renderRows(
    'storeOrdersTable',
    items.map((item) => {
      const statusActions = getStoreOrderActions(item.status)
      const refundActions = item.canCompleteRefund
        ? [
            `<button class="table-button" data-action="refund-store-order" data-id="${item.id}" data-restock="true" type="button">退款并回库</button>`,
            `<button class="table-button" data-action="refund-store-order" data-id="${item.id}" data-restock="false" type="button">退款不回库</button>`,
          ]
        : []
      const actionsHtml = [...statusActions.map((action) => `
            <button
              class="table-button"
              data-action="update-store-order-status"
              data-id="${item.id}"
              data-status="${action.nextStatus}"
              data-label="${action.label}"
              type="button"
            >${action.label}</button>`), ...refundActions].join('')

      return `
      <tr>
        <td>${item.orderNo}</td>
        <td>${item.userLabel}</td>
        <td>${item.title}</td>
        <td>
          <div class="assign-box">
            <span class="assign-box__name">${item.assignedRiderName || '未派单'}</span>
            <select data-assign-select="store-${item.id}">
              ${renderRiderOptions(item.assignedRiderId || '')}
            </select>
            <button class="table-button" data-action="assign-store-order-rider" data-id="${item.id}" type="button">保存派单</button>
          </div>
        </td>
        <td>${formatOrderStatus(item.status)}</td>
        <td>¥${Number(item.amount || 0).toFixed(2)}</td>
        <td>${item.createdAtText}</td>
        <td>
          ${actionsHtml
            ? `<div class="table-action-group">${actionsHtml}</div>`
            : '<span class="table-action-placeholder">-</span>'}
        </td>
      </tr>
    `
    }),
    8,
  )
  bindStoreOrderActions()
}

async function loadServiceOrders() {
  const res = await request('/service-orders')
  const items = Array.isArray(res?.items) ? res.items : []
  renderRows(
    'serviceOrdersTable',
    items.map((item) => {
      const statusActions = getServiceOrderActions(item.status)
      const actionsHtml = statusActions.map((action) => `
        <button
          class="table-button"
          data-action="update-service-order-status"
          data-id="${item.id}"
          data-status="${action.nextStatus}"
          data-label="${action.label}"
          type="button"
        >${action.label}</button>
      `).join('')

      return `
      <tr>
        <td>${item.orderNo}</td>
        <td>${item.userLabel}</td>
        <td>${item.title}</td>
        <td>
          <div class="assign-box">
            <span class="assign-box__name">${item.assignedRiderName || '未派单'}</span>
            <select data-assign-select="service-${item.id}">
              ${renderRiderOptions(item.assignedRiderId || '')}
            </select>
            <button class="table-button" data-action="assign-service-order-rider" data-id="${item.id}" type="button">保存派单</button>
          </div>
        </td>
        <td>${item.contactPhone}</td>
        <td>${formatOrderStatus(item.status)}</td>
        <td>¥${Number(item.amount || 0).toFixed(2)}</td>
        <td>${item.createdAtText}</td>
        <td>${actionsHtml ? `<div class="table-action-group">${actionsHtml}</div>` : '<span class="table-action-placeholder">-</span>'}</td>
      </tr>
    `
    }),
    9,
  )
  bindServiceOrderActions()
}

async function loadRiders() {
  const res = await request('/riders')
  const items = Array.isArray(res?.items) ? res.items : []
  riderItems = items
  renderRows(
    'ridersTable',
    items.map((item) => `
      <tr>
        <td>${item.name}</td>
        <td>${item.mobile}</td>
        <td>${item.userLabel || item.userId || '-'}</td>
        <td>${formatRiderStatus(item.status)}</td>
        <td>${item.userLastLoginAtText || '-'}</td>
        <td>${item.notes || '-'}</td>
        <td>${item.createdAtText}</td>
        <td><button class="table-button" data-action="edit-rider" data-id="${item.id}" type="button">编辑</button></td>
      </tr>
    `),
    8,
  )
  bindRiderActions()
}

async function loadLoginUsers(keyword = '') {
  const query = keyword.trim() ? `?keyword=${encodeURIComponent(keyword.trim())}` : ''
  const res = await request(`/login-users${query}`)
  loginUserItems = Array.isArray(res?.items) ? res.items : []
  renderLoginUserOptions()
}

async function loadInventoryLogs() {
  const res = await request('/inventory-logs')
  const items = Array.isArray(res?.items) ? res.items : []
  inventoryLogItems = items
  renderRows(
    'inventoryLogsTable',
    items.map((item) => `
      <tr>
        <td>${item.productName}</td>
        <td>${item.skuName}</td>
        <td>${formatBizTypeLabel(item.bizType)}</td>
        <td>${formatInventoryChangeQty(item.changeQty)}</td>
        <td>${item.beforeStock}</td>
        <td>${item.afterStock}</td>
        <td>${item.remark || '-'}</td>
        <td>${item.createdAtText}</td>
      </tr>
    `),
    8,
  )
}

async function refreshAll() {
  if (refreshInFlight) {
    return
  }
  refreshInFlight = true
  setStatus(`正在读取 ${API_BASE_URL} 的真实数据`)
  try {
    await Promise.all([loadDashboard(), loadProductCategories(), loadProducts(), loadInventoryLogs()])
    await Promise.all([loadLoginUsers(), loadRiders()])
    await Promise.all([loadStoreOrders(), loadServiceOrders()])
    setStatus('数据已刷新，可直接用于本地联调')
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error'
    setStatus(`读取失败：${message}，请确认后端正在运行且允许浏览器访问`)
  } finally {
    refreshInFlight = false
  }
}

async function refreshLivePanels() {
  if (refreshInFlight || document.hidden) {
    return
  }
  try {
    await Promise.all([loadDashboard(), loadLoginUsers(), loadRiders(), loadStoreOrders(), loadServiceOrders()])
    setAutoRefreshText(`自动刷新运行中 · 3 秒 · ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error'
    setAutoRefreshText(`自动刷新失败 · ${message}`)
  }
}

async function refreshSlowPanels() {
  if (refreshInFlight || document.hidden) {
    return
  }
  try {
    await Promise.all([loadProductCategories(), loadProducts(), loadInventoryLogs()])
  } catch (_) {
    // ignore
  }
}

function stopAutoRefresh() {
  if (liveRefreshTimer) {
    clearInterval(liveRefreshTimer)
    liveRefreshTimer = null
  }
  if (slowRefreshTimer) {
    clearInterval(slowRefreshTimer)
    slowRefreshTimer = null
  }
}

function startAutoRefresh() {
  stopAutoRefresh()
  liveRefreshTimer = setInterval(() => {
    void refreshLivePanels()
  }, LIVE_REFRESH_INTERVAL)
  slowRefreshTimer = setInterval(() => {
    void refreshSlowPanels()
  }, SLOW_REFRESH_INTERVAL)
  setAutoRefreshText('自动刷新已开启 · 3 秒')
}

const refreshButton = document.getElementById('refreshButton')
if (refreshButton) {
  refreshButton.addEventListener('click', () => {
    void refreshAll()
  })
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    setAutoRefreshText('页面已隐藏，自动刷新暂停')
    stopAutoRefresh()
    return
  }
  setAutoRefreshText('页面已恢复，自动刷新重启')
  void refreshLivePanels()
  startAutoRefresh()
})

const resetProductFormButton = document.getElementById('resetProductFormButton')
if (resetProductFormButton) {
  resetProductFormButton.addEventListener('click', () => {
    resetProductForm()
  })
}

const resetRiderFormButton = document.getElementById('resetRiderFormButton')
if (resetRiderFormButton) {
  resetRiderFormButton.addEventListener('click', () => {
    resetRiderForm()
  })
}

const searchLoginUsersButton = document.getElementById('searchLoginUsersButton')
if (searchLoginUsersButton) {
  searchLoginUsersButton.addEventListener('click', async () => {
    const keyword = document.getElementById('riderLoginUserKeyword')?.value || ''
    try {
      await loadLoginUsers(keyword)
      const autoPicked = autoPickLoginUserIfNeeded()
      if (!loginUserItems.length) {
        setStatus('未找到匹配的已登录用户')
      } else if (autoPicked) {
        setStatus(`已自动选中 1 个匹配用户：${loginUserItems[0].label || loginUserItems[0].id}`)
      } else {
        setStatus(`已找到 ${loginUserItems.length} 个已登录用户，请在下拉框中选择`)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '读取失败'
      setStatus(`读取已登录用户失败：${message}`)
    }
  })
}

const riderLoginUserKeyword = document.getElementById('riderLoginUserKeyword')
if (riderLoginUserKeyword) {
  riderLoginUserKeyword.addEventListener('keydown', async (event) => {
    if (event.key !== 'Enter') {
      return
    }
    event.preventDefault()
    const keyword = event.target?.value || ''
    try {
      await loadLoginUsers(keyword)
      const autoPicked = autoPickLoginUserIfNeeded()
      if (!loginUserItems.length) {
        setStatus('未找到匹配的已登录用户')
      } else if (autoPicked) {
        setStatus(`已自动选中 1 个匹配用户：${loginUserItems[0].label || loginUserItems[0].id}`)
      } else {
        setStatus(`已找到 ${loginUserItems.length} 个已登录用户，请在下拉框中选择`)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '读取失败'
      setStatus(`读取已登录用户失败：${message}`)
    }
  })
}

const riderLoginUserSelect = document.getElementById('riderLoginUserSelect')
if (riderLoginUserSelect) {
  riderLoginUserSelect.addEventListener('change', (event) => {
    const value = event.target?.value || ''
    applySelectedLoginUser(value)
  })
}

const productUnitInput = document.getElementById('productUnit')
if (productUnitInput) {
  productUnitInput.addEventListener('input', () => {
    syncDefaultSkuHint()
  })
}

const productForm = document.getElementById('productForm')
if (productForm) {
  productForm.addEventListener('submit', async (event) => {
    event.preventDefault()
    const productId = document.getElementById('productId')?.value || ''
    const payload = collectProductFormData()
    const validationError = validateProductPayload(payload)
    if (validationError) {
      setStatus(`商品保存失败：${validationError}`)
      setFormResult(`商品保存失败：${validationError}`, 'error')
      return
    }
    try {
      let result
      if (productId) {
        result = await requestJson(`/products/${productId}`, 'PATCH', payload)
      } else {
        result = await requestJson('/products', 'POST', payload)
      }
      await loadProducts()
      const savedItem = result?.item || null
      if (savedItem?.id) {
        const exists = productItems.find((item) => item.id === savedItem.id) || savedItem
        fillProductForm(exists)
        const statusText = formatProductStatus(exists.status)
        const message = `商品已保存：${exists.name}，当前状态为${statusText}。如需前台展示，请将状态切换为“已上架”。`
        setStatus(message)
        setFormResult(message, 'success')
      } else {
        setStatus('商品已保存，但返回结果缺少商品信息')
        setFormResult('商品已保存，但返回结果缺少商品信息，请刷新列表确认。', 'error')
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '保存失败'
      setStatus(`商品保存失败：${message}`)
      setFormResult(`商品保存失败：${message}`, 'error')
    }
  })
}

const riderForm = document.getElementById('riderForm')
if (riderForm) {
  riderForm.addEventListener('submit', async (event) => {
    event.preventDefault()
    const riderId = document.getElementById('riderId')?.value || ''
    const payload = collectRiderFormData()
    const validationError = validateRiderPayload(payload)
    if (validationError) {
      setStatus(`配送员保存失败：${validationError}`)
      setRiderFormResult(`配送员保存失败：${validationError}`, 'error')
      return
    }
    try {
      let result
      if (riderId) {
        result = await requestJson(`/riders/${riderId}`, 'PATCH', payload)
      } else {
        result = await requestJson('/riders', 'POST', payload)
      }
      await Promise.all([loadLoginUsers(), loadRiders(), loadStoreOrders(), loadServiceOrders()])
      const savedItem = result?.item || null
      const message = savedItem?.id
        ? `配送员已保存：${savedItem.name}，当前状态为${formatRiderStatus(savedItem.status)}。`
        : '配送员已保存，请刷新列表确认。'
      if (savedItem?.id) {
        const exists = riderItems.find((item) => item.id === savedItem.id) || savedItem
        fillRiderForm(exists)
      }
      setStatus(message)
      setRiderFormResult(message, 'success')
    } catch (error) {
      const message = error instanceof Error ? error.message : '保存失败'
      setStatus(`配送员保存失败：${message}`)
      setRiderFormResult(`配送员保存失败：${message}`, 'error')
    }
  })
}

const uploadImageButton = document.getElementById('uploadImageButton')
if (uploadImageButton) {
  uploadImageButton.addEventListener('click', async () => {
    const fileInput = document.getElementById('productImageFile')
    const uploadHint = document.getElementById('uploadHint')
    const file = fileInput?.files?.[0]
    if (!file) {
      setStatus('请先选择图片文件')
      return
    }
    try {
      if (uploadHint) {
        uploadHint.textContent = '正在上传图片...'
      }
      const res = await uploadFile(file, 'products')
      const url = res?.item?.url || ''
      setInputValue('productCoverUrl', url)
      const coverInput = document.getElementById('productCoverUrl')
      if (coverInput) {
        coverInput.dispatchEvent(new Event('input', { bubbles: true }))
        coverInput.dispatchEvent(new Event('change', { bubbles: true }))
      }
      renderUploadUrl(url)
      renderImagePreview(url)
      if (uploadHint) {
        uploadHint.textContent = `上传成功：${url}`
      }
      setStatus('商品封面图上传成功')
      setFormResult('商品封面图上传成功，请继续填写商品信息并点击“保存商品”。', 'success')
    } catch (error) {
      const message = error instanceof Error ? error.message : '上传失败'
      if (uploadHint) {
        uploadHint.textContent = `上传失败：${message}`
      }
      setStatus(`商品封面图上传失败：${message}`)
      setFormResult(`商品封面图上传失败：${message}`, 'error')
    }
  })
}

void refreshAll()
startAutoRefresh()
