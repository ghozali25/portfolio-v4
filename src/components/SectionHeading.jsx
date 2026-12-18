import React from "react";

// Judul seksi seragam: besar, gradient biru-teal, di tengah + subjudul.
// Dipakai About, Portfolio, Experience, Education, Contact.
export default function SectionHeading({ title, subtitle, className = "" }) {
  return (
    <div className={`text-center ${className}`} data-aos="fade-up" data-aos-duration="800">
      <h2 className="inline-block text-3xl md:text-5xl font-bold text-center mx-auto text-transparent bg-clip-text bg-gradient-to-r from-[#2563eb] to-[#14b8a6]">
        <span
          style={{
            color: "#2563eb",
            backgroundImage: "linear-gradient(45deg, #2563eb 10%, #14b8a6 93%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          {title}
        </span>
      </h2>
      {subtitle && (
        <p className="text-slate-400 max-w-2xl mx-auto text-sm md:text-base mt-2">
          {subtitle}
        </p>
      )}
    </div>
  );
}
