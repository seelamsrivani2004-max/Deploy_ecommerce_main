export default function Footer() {
  return (
    <footer className="w-full py-4 border-t flex flex-col items-center text-sm text-gray-600 text-center">
      <p className="flex flex-col items-center gap-1">
        Developed with <span className="text-red-500">❤️</span> by{" "}
        <a
          href="https://www.linkedin.com/in/srivaniseelam"
          target="_blank"
          className="text-blue-600 hover:underline"
        >
          Srivani Seelam
        </a>
      </p>

      <div className="flex flex-col items-center gap-1 mt-2">
        <a
          href="mailto:seelamsrivani2004@gmail.com"
          className="text-blue-600 hover:underline"
        >
          seelamsrivani2004@gmail.com{" "}
        </a>

        <span className="flex items-center gap-1 text-gray-500 text-sm">
          <i className="bi bi-geo-alt-fill" style={{ fontSize: "20px" }}></i>
          Hyderabad, India
        </span>
      </div>
    </footer>
  );
}

