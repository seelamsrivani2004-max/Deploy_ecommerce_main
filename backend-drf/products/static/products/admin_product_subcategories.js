document.addEventListener("DOMContentLoaded", () => {
  const categoryField = document.getElementById("id_category");
  const audienceField = document.getElementById("id_audience");
  const subcategoryField = document.getElementById("id_subcategory");

  if (!categoryField || !subcategoryField) return;

  const subcategoryMap = JSON.parse(
    subcategoryField.dataset.subcategoryMap || "{}"
  );

  const updateSubcategories = () => {
    const categoryChoices = subcategoryMap[categoryField.value] || {};
    const options =
      categoryChoices[audienceField?.value || ""] || categoryChoices[""] || [];
    const previousValue = subcategoryField.value;

    subcategoryField.replaceChildren(new Option("---------", ""));
    options.forEach(([value, label]) => {
      subcategoryField.add(new Option(label, value));
    });

    if (options.some(([value]) => value === previousValue)) {
      subcategoryField.value = previousValue;
    }
  };

  categoryField.addEventListener("change", updateSubcategories);
  audienceField?.addEventListener("change", updateSubcategories);
  updateSubcategories();
});
