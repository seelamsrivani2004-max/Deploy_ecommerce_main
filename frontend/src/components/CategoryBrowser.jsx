import { createElement } from "react";
import { Link } from "react-router-dom";
import { LayoutGrid } from "lucide-react";
import { productCategories } from "../data/categories";

const CategoryBrowser = ({ categoryId = "", audienceId = "" }) => {
  const category = productCategories.find((item) => item.id === categoryId);
  const audience = category?.audiences?.find(
    (item) => item.id === audienceId
  );
  const isAudienceSelection = Boolean(category?.audiences && !audienceId);
  const subcategories = audience?.subcategories || category?.subcategories;

  const title = !category
    ? "Shop by category"
    : audience
      ? `Shop ${audience.label}'s ${category.label}`
      : isAudienceSelection
        ? "Shop fashion for"
        : `Explore ${category.label}`;

  return (
    <section id="shop-categories" className="category-browser py-4">
      <div className="container">
        <div className="mb-3">
          <p className="text-primary text-uppercase fw-semibold small mb-1">
            Find your favorites
          </p>
          <h2 className="h3 fw-bold mb-0">{title}</h2>
        </div>

        {!category ? (
          <div className="category-tile-row" aria-label="Product categories">
            <Link
              to="/#products"
              className="category-tile text-decoration-none"
            >
              <span className="category-icon">
                <LayoutGrid size={24} />
              </span>
              <span>All products</span>
            </Link>
            {productCategories.map(({ id, label, icon }) => (
              <Link
                to={`/category/${id}`}
                className="category-tile text-decoration-none"
                key={id}
              >
                <span className="category-icon">
                  {createElement(icon, { size: 24 })}
                </span>
                <span>{label}</span>
              </Link>
            ))}
          </div>
        ) : isAudienceSelection ? (
          <div className="category-tile-row" aria-label="Fashion audiences">
            {category.audiences.map(({ id, label, icon }) => (
              <Link
                to={`/category/${category.id}/${id}`}
                className="category-tile category-tile-small text-decoration-none"
                key={id}
              >
                <span className="category-icon">
                  {createElement(icon, { size: 22 })}
                </span>
                <span>{label}</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="subcategory-tile-row" aria-label="Subcategories">
            {subcategories.map(([id, label, icon]) => (
              <Link
                to={
                  audience
                    ? `/category/${category.id}/${audience.id}/${id}`
                    : `/category/${category.id}/${id}`
                }
                className="subcategory-tile text-decoration-none"
                key={id}
              >
                <span className="subcategory-icon">
                  {createElement(icon, { size: 22 })}
                </span>
                <span>{label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default CategoryBrowser;
