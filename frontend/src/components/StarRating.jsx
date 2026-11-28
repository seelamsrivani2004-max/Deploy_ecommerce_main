import { Star } from "lucide-react";

const StarRating = ({
  value = 0,
  onRate,
  disabled = false,
  label = "Product rating",
}) => {
  const interactive = typeof onRate === "function";

  return (
    <div
      className="d-inline-flex align-items-center gap-1"
      role={interactive ? "group" : "img"}
      aria-label={label}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        const icon = (
          <Star
            aria-hidden="true"
            size={18}
            fill={filled ? "currentColor" : "none"}
          />
        );

        return interactive ? (
          <button
            key={star}
            type="button"
            className={`btn btn-link p-0 lh-1 ${
              filled ? "text-warning" : "text-secondary"
            }`}
            aria-label={`Rate ${star} out of 5 stars`}
            aria-pressed={star === value}
            disabled={disabled}
            onClick={() => onRate(star)}
          >
            {icon}
          </button>
        ) : (
          <span
            key={star}
            className={filled ? "text-warning" : "text-secondary"}
          >
            {icon}
          </span>
        );
      })}
    </div>
  );
};

export default StarRating;
