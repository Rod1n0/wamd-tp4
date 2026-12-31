import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import ProductCard from './ProductCard';
import ProductFormModal from './ProductFormModal';
import { addToCart } from '../redux/actions';
import api from '../services/api';

const ProductList = ({ user, token, onAuthExpired }) => {
  const dispatch = useDispatch();

  const [products, setProducts] = useState([]);
  const [apiConnected, setApiConnected] = useState(false);
  const [dbMode, setDbMode] = useState('');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  const [inspectedProduct, setInspectedProduct] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [modalError, setModalError] = useState('');

  const [refreshTick, setRefreshTick] = useState(0);

  const handleRefresh = useCallback(() => {
    setLoading(true);
    setApiError('');
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api.getProducts(),
      api.getHealth().catch(() => null),
    ])
      .then(([data, health]) => {
        if (cancelled) return;
        if (Array.isArray(data)) {
          const normalized = data.map((p) => ({
            ...p,
            id: p.id || p._id,
            image: p.imageUrl || p.image,
            imageUrl: p.imageUrl || p.image,
          }));
          setProducts(normalized);
          setApiConnected(true);
          if (health?.database?.connectedToMongo) {
            setDbMode('MongoDB');
          } else if (health) {
            setDbMode('Local Store');
          }
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setApiConnected(false);
        setDbMode('');
        setApiError(
          err.message || 'Failed to load products from the backend API.'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['All', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((product) => {
        const matchesCategory =
          selectedCategory === 'All' || product.category === selectedCategory;
        const query = searchQuery.trim().toLowerCase();
        const matchesSearch =
          !query ||
          (product.name && product.name.toLowerCase().includes(query)) ||
          (product.specs && product.specs.toLowerCase().includes(query)) ||
          (product.description &&
            product.description.toLowerCase().includes(query));

        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
        return String(a.id || a._id).localeCompare(String(b.id || b._id));
      });
  }, [products, searchQuery, selectedCategory, sortBy]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSortBy('featured');
  };

  const showTransientStatus = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 4000);
  };

  const handleCreateProduct = async (productPayload) => {
    try {
      const created = await api.createProduct(productPayload, token);
      const normalized = {
        ...created,
        id: created.id || created._id,
        image: created.imageUrl || created.image,
        imageUrl: created.imageUrl || created.image,
      };
      setProducts((prev) => [...prev, normalized]);
      showTransientStatus(`Created "${normalized.name}" via POST /api/products`);
    } catch (err) {
      if (err.status === 401 && onAuthExpired) {
        onAuthExpired();
      }
      throw err;
    }
  };

  const handleUpdateProduct = async (productPayload) => {
    const targetId = editingProduct.id || editingProduct._id;
    try {
      const updated = await api.updateProduct(targetId, productPayload, token);
      const normalized = {
        ...updated,
        id: updated.id || updated._id,
        image: updated.imageUrl || updated.image,
        imageUrl: updated.imageUrl || updated.image,
      };
      setProducts((prev) =>
        prev.map((p) => ((p.id || p._id) === targetId ? normalized : p))
      );
      setInspectedProduct(null);
      showTransientStatus(
        `Updated "${normalized.name}" via PUT /api/products/${targetId}`
      );
    } catch (err) {
      if (err.status === 401 && onAuthExpired) {
        onAuthExpired();
      }
      throw err;
    }
  };

  const handleDeleteProduct = async (product) => {
    const targetId = product.id || product._id;
    setModalError('');
    setDeleting(true);

    try {
      await api.deleteProduct(targetId, token);
      setProducts((prev) => prev.filter((p) => (p.id || p._id) !== targetId));
      setInspectedProduct(null);
      setConfirmDelete(false);
      showTransientStatus(
        `Deleted "${product.name}" via DELETE /api/products/${targetId}`
      );
    } catch (err) {
      if (err.status === 401 && onAuthExpired) {
        setInspectedProduct(null);
        setConfirmDelete(false);
        onAuthExpired();
      } else {
        setModalError(err.message || 'Failed to delete product.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenInspect = (product) => {
    setModalError('');
    setConfirmDelete(false);
    setInspectedProduct(product);
  };

  const handleCloseInspect = () => {
    if (deleting) return;
    setModalError('');
    setConfirmDelete(false);
    setInspectedProduct(null);
  };

  return (
    <section className="catalog-section">
      <div className="catalog-header">
        <div>
          <h1 className="catalog-title">Hardware &amp; Peripherals</h1>
          <p className="catalog-subtitle">
            Curated laptops, monitors, keyboards, and components.
          </p>
        </div>
        <div className="catalog-header-meta">
          <span className="api-status-badge">
            <span
              className={`api-dot ${apiConnected ? 'online' : 'offline'}`}
            />
            {loading
              ? 'Loading from API...'
              : apiConnected
                ? dbMode
                  ? `API Connected (${dbMode})`
                  : 'REST API Connected'
                : 'API Disconnected'}
          </span>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={handleRefresh}
            disabled={loading}
          >
            {loading ? 'Syncing...' : 'Refresh'}
          </button>
          {user && (
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => setShowCreateModal(true)}
            >
              + New Product
            </button>
          )}
          <span className="catalog-count">
            {filteredProducts.length} of {products.length} items
          </span>
        </div>
      </div>

      {statusMessage && (
        <div className="status-banner" role="status">
          {statusMessage}
        </div>
      )}

      {apiError && (
        <div className="error-banner" role="alert">
          <div>
            <strong>API Error:</strong> {apiError}
          </div>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={handleRefresh}
            disabled={loading}
          >
            Retry
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="search-field">
          <svg
            className="search-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search laptops, monitors, specs..."
            aria-label="Search products"
          />
          {searchQuery && (
            <button
              type="button"
              className="clear-search-btn"
              onClick={() => setSearchQuery('')}
            >
              Clear
            </button>
          )}
        </div>

        <div className="toolbar-controls">
          <div className="category-tabs" role="tablist">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={`category-tab ${
                  selectedCategory === category ? 'active' : ''
                }`}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="sort-control">
            <label htmlFor="sort-select" className="sort-label">
              Sort
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading-state" role="status" aria-live="polite">
          <div className="loading-spinner" />
          <h3>Loading products from backend...</h3>
          <p>Fetching live catalog data from Express REST API.</p>
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id || product._id}
              product={product}
              onSelectProduct={handleOpenInspect}
            />
          ))}
        </div>
      ) : apiError ? (
        <div className="empty-state">
          <h3>Could not load products</h3>
          <p>{apiError}</p>
          <button
            type="button"
            className="btn-primary"
            onClick={handleRefresh}
          >
            Retry Connection
          </button>
        </div>
      ) : (
        <div className="empty-state">
          <h3>No matching products</h3>
          <p>Try a different search term or reset your active filters.</p>
          <button
            type="button"
            className="btn-primary"
            onClick={handleResetFilters}
          >
            Reset Filters
          </button>
        </div>
      )}

      {inspectedProduct && (
        <div
          className="modal-backdrop"
          onClick={handleCloseInspect}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-category">
                  {inspectedProduct.category}
                  {inspectedProduct.stock !== undefined &&
                    ` · Stock: ${inspectedProduct.stock}`}
                </span>
                <h2 className="modal-title">{inspectedProduct.name}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={handleCloseInspect}
                disabled={deleting}
              >
                Close
              </button>
            </div>

            <div className="modal-body">
              {modalError && (
                <div className="form-alert-error" style={{ marginBottom: '0.85rem' }}>
                  {modalError}
                </div>
              )}
              {inspectedProduct.specs && (
                <div className="modal-spec-block">
                  <h4>Specifications</h4>
                  <p>{inspectedProduct.specs}</p>
                </div>
              )}
              <div className="modal-spec-block">
                <h4>Overview</h4>
                <p>{inspectedProduct.description}</p>
              </div>
              <div className="modal-price-row">
                <span>Price</span>
                <strong>
                  {Number(inspectedProduct.price).toLocaleString('fr-DZ')} DZD
                </strong>
              </div>
            </div>

            <div className="modal-footer">
              {user &&
                (confirmDelete ? (
                  <>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                    >
                      Cancel Delete
                    </button>
                    <button
                      type="button"
                      className="btn-danger-outline"
                      onClick={() => handleDeleteProduct(inspectedProduct)}
                      disabled={deleting}
                    >
                      {deleting ? 'Deleting...' : 'Confirm Delete'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn-danger-outline"
                      onClick={() => setConfirmDelete(true)}
                      disabled={deleting}
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setEditingProduct(inspectedProduct);
                        setInspectedProduct(null);
                      }}
                    >
                      Edit
                    </button>
                  </>
                ))}
              {!confirmDelete && (
                <>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleCloseInspect}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      dispatch(
                        addToCart({
                          ...inspectedProduct,
                          id: inspectedProduct.id || inspectedProduct._id,
                          image:
                            inspectedProduct.imageUrl || inspectedProduct.image,
                        })
                      );
                      setInspectedProduct(null);
                    }}
                  >
                    Add to Cart
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <ProductFormModal
          onClose={() => setShowCreateModal(false)}
          onSave={handleCreateProduct}
        />
      )}

      {editingProduct && (
        <ProductFormModal
          initialProduct={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSave={handleUpdateProduct}
        />
      )}
    </section>
  );
};

export default ProductList;
