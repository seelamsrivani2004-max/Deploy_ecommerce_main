import { Link, useParams } from "react-router-dom";
import CategoryBrowser from "../components/CategoryBrowser";
import { productCategories } from "../data/categories";
import Products from "./Products";

const CategoryPage = () => {
  const { categoryId, segment, audienceId, subcategoryId } = useParams();
  const category = productCategories.find((item) => item.id === categoryId);
  const hasAudienceLevels = Boolean(category?.audiences);
  const selectedAudienceId = hasAudienceLevels
    ? audienceId || segment || ""
    : "";
  const audience = category?.audiences?.find(
    (item) => item.id === selectedAudienceId
  );
  const selectedSubcategoryId = hasAudienceLevels
    ? subcategoryId || ""
    : segment || subcategoryId || "";
  const availableSubcategories =
    audience?.subcategories || category?.subcategories || [];
  const selectedSubcategory = availableSubcategories.find(
    ([id]) => id === selectedSubcategoryId
  );

  if (!category || (selectedAudienceId && !audience)) {
    return (
      <main className="container py-5 text-center">
        <h1 className="h3">Category not found</h1>
        <Link to="/" className="btn btn-primary mt-3">
          Browse all categories
        </Link>
      </main>
    );
  }

  if (selectedSubcategoryId && !selectedSubcategory) {
    return (
      <main className="container py-5 text-center">
        <h1 className="h3">Subcategory not found</h1>
        <Link
          to={
            audience
              ? `/category/${category.id}/${audience.id}`
              : `/category/${category.id}`
          }
          className="btn btn-primary mt-3"
        >
          Back to {audience ? `${audience.label}'s categories` : category.label}
        </Link>
      </main>
    );
  }

  const breadcrumbItems = [
    { label: "All categories", to: "/" },
    { label: category.label, to: `/category/${category.id}` },
    ...(audience
      ? [
          {
            label: audience.label,
            to: `/category/${category.id}/${audience.id}`,
          },
        ]
      : []),
    ...(selectedSubcategory
      ? [{ label: selectedSubcategory[1], to: "" }]
      : []),
  ];

  return (
    <main>
      <nav className="container pt-4" aria-label="Breadcrumb">
        <ol className="breadcrumb mb-0">
          {breadcrumbItems.map((item, index) => (
            <li
              className={`breadcrumb-item ${
                index === breadcrumbItems.length - 1 ? "active" : ""
              }`}
              aria-current={
                index === breadcrumbItems.length - 1 ? "page" : undefined
              }
              key={`${item.label}-${index}`}
            >
              {item.to && index !== breadcrumbItems.length - 1 ? (
                <Link to={item.to}>{item.label}</Link>
              ) : (
                item.label
              )}
            </li>
          ))}
        </ol>
      </nav>

      {selectedSubcategory ? (
        <Products
          filters={{
            category: category.id,
            audience: audience?.id || "",
            subcategory: selectedSubcategory[0],
          }}
        />
      ) : (
        <CategoryBrowser
          categoryId={category.id}
          audienceId={audience?.id || ""}
        />
      )}
    </main>
  );
};

export default CategoryPage;
