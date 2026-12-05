(() => {
  "use strict";

  const config = window.LORE_CONFIG || {};
  const byId = (id) => document.getElementById(id);
  const clean = (value) => typeof value === "string" ? value.trim() : "";
  const setText = (id, value) => {
    const element = byId(id);
    if (element) element.textContent = value;
  };
  const normalizePhone = (value) => value.replace(/[^\d+]/g, "");

  function configureContact() {
    const email = clean(config.email);
    const phone = clean(config.phone);
    const address = clean(config.address);
    const hours = clean(config.hours);
    setText("contact-address", address || "Ubicación por confirmar");
    setText("contact-email", email || "Correo por confirmar");
    setText("contact-phone", phone || "Teléfono por confirmar");
    const hoursElement = byId("contact-hours");
    hoursElement.textContent = hours;
    hoursElement.closest(".contact-card").hidden = !hours;
    setText("footer-email", email || "Correo por confirmar");
    setText("footer-phone", phone || "Teléfono por confirmar");
    setText("footer-address", address || "Ubicación por confirmar");

    if (email) {
      const link = byId("email-link");
      link.href = `mailto:${encodeURIComponent(email).replace(/%40/gi, "@")}`;
      link.hidden = false;
    }
    if (phone) {
      const link = byId("phone-link");
      link.href = `tel:${normalizePhone(phone)}`;
      link.hidden = false;
    }

    const mapQuery = clean(config.mapQuery) || address;
    if (mapQuery) {
      const map = document.createElement("iframe");
      map.title = `Mapa de ubicación de ${clean(config.businessName) || "Lore Diseña"}`;
      map.loading = "lazy";
      map.referrerPolicy = "no-referrer-when-downgrade";
      map.src = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`;
      byId("map-panel").replaceChildren(map);
      const link = byId("map-link");
      link.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
      link.hidden = false;
    }

    const networks = [
      ["instagram", "Instagram"],
      ["facebook", "Facebook"],
      ["pinterest", "Pinterest"]
    ];
    const socialContainer = byId("social-links");
    const footerSocialContainer = byId("footer-social-links");
    for (const [key, label] of networks) {
      const url = clean(config.social && config.social[key]);
      if (!url) continue;
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") continue;
        for (const container of [socialContainer, footerSocialContainer]) {
          const link = document.createElement("a");
          link.href = parsed.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = label;
          container.append(link);
        }
      } catch {
        continue;
      }
    }
    socialContainer.hidden = socialContainer.childElementCount === 0;
    footerSocialContainer.hidden = footerSocialContainer.childElementCount === 0;
    if (config.whatsapp) {
      const number = normalizePhone(clean(config.whatsapp));
      if (/^\+?\d{8,15}$/.test(number)) {
        const link = byId("whatsapp-link");
        link.href = `https://wa.me/${number.replace(/^\+/, "")}`;
        link.hidden = false;
      }
    }

    const structuredData = {
      "@context": "https://schema.org",
      "@type": "Tailor",
      name: clean(config.businessName) || "Lore Diseña",
      description: "Diseño y confección de vestuario escénico a medida para danza, presentaciones y teatro.",
      areaServed: { "@type": "Country", name: "Chile" },
      knowsAbout: ["Vestuario para danza", "Vestuario para presentaciones y competencias", "Vestuario teatral", "Vestuario escénico personalizado"]
    };
    if (email) structuredData.email = email;
    if (phone) structuredData.telephone = phone;
    if (address) structuredData.address = { "@type": "PostalAddress", streetAddress: address, addressCountry: "CL" };
    const schema = document.createElement("script");
    schema.type = "application/ld+json";
    schema.textContent = JSON.stringify(structuredData);
    document.head.append(schema);
  }

  function setupMenu() {
    const button = document.querySelector(".menu-toggle");
    const nav = byId("primary-nav");
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      nav.classList.toggle("is-open", open);
    });
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        nav.classList.remove("is-open");
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-label", "Abrir menú");
      }
    });
  }

  function setupGallery() {
    const dialog = byId("lightbox");
    const image = dialog.querySelector("img");
    const caption = dialog.querySelector("p");
    const previous = dialog.querySelector(".lightbox-prev");
    const next = dialog.querySelector(".lightbox-next");
    let photos = [];
    let currentIndex = 0;
    let currentCaption = "";

    function showPhoto(index) {
      currentIndex = (index + photos.length) % photos.length;
      const photo = photos[currentIndex];
      const position = photos.length > 1 ? ` · ${currentIndex + 1} de ${photos.length}` : "";
      image.src = photo.src;
      image.alt = photo.alt;
      caption.textContent = `${currentCaption}${position}`;
      dialog.setAttribute("aria-label", `${currentCaption}${photos.length > 1 ? `, foto ${currentIndex + 1} de ${photos.length}` : ""}`);
      previous.hidden = photos.length < 2;
      next.hidden = photos.length < 2;
    }

    document.querySelectorAll(".gallery-item").forEach((item) => {
      item.addEventListener("click", () => {
        const cover = item.querySelector("img");
        const sources = (item.dataset.photos || cover.getAttribute("src")).split("|");
        const descriptions = (item.dataset.alts || cover.alt).split("|");
        photos = sources.map((src, index) => ({
          src: src.trim(),
          alt: descriptions[index] ? descriptions[index].trim() : cover.alt
        }));
        currentCaption = item.dataset.caption || cover.alt;
        showPhoto(0);
        dialog.showModal();
      });
    });

    previous.addEventListener("click", () => showPhoto(currentIndex - 1));
    next.addEventListener("click", () => showPhoto(currentIndex + 1));
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" && photos.length > 1) {
        event.preventDefault();
        showPhoto(currentIndex - 1);
      } else if (event.key === "ArrowRight" && photos.length > 1) {
        event.preventDefault();
        showPhoto(currentIndex + 1);
      }
    });
    dialog.querySelector(".lightbox-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  function setupServiceLinks() {
    document.querySelectorAll("[data-service]").forEach((link) => {
      link.addEventListener("click", () => {
        const select = document.querySelector('[name="service"]');
        const option = Array.from(select.options).find((item) => item.textContent === link.dataset.service);
        if (option) select.value = option.value;
      });
    });
  }

  function setupQuoteForm() {
    const form = byId("quote-form");
    const status = byId("form-status");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      status.textContent = "";
      status.removeAttribute("data-state");
      if (!form.reportValidity()) return;

      const data = new FormData(form);
      const phone = normalizePhone(clean(config.whatsapp || config.phone));
      if (!/^\+?\d{8,15}$/.test(phone)) {
        status.dataset.state = "error";
        status.textContent = "El número de WhatsApp no está configurado correctamente.";
        return;
      }

      const email = clean(data.get("email"));
      const contactPhone = clean(data.get("phone"));
      const message = [
        "Hola, quisiera cotizar un vestuario artístico.",
        "",
        `Nombre: ${clean(data.get("name"))}`,
        ...(email ? [`Correo: ${email}`] : []),
        ...(contactPhone ? [`Teléfono: ${contactPhone}`] : []),
        `Servicio: ${clean(data.get("service"))}`,
        ...(clean(data.get("message")) ? ["", "Descripción del proyecto:", clean(data.get("message"))] : [])
      ].join("\n");
      const whatsappUrl = `https://wa.me/${phone.replace(/^\+/, "")}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      status.dataset.state = "success";
      status.textContent = "WhatsApp se abrió con tu cotización lista. Revísala y pulsa Enviar.";
    });
  }

  configureContact();
  setupMenu();
  setupGallery();
  setupServiceLinks();
  setupQuoteForm();
  setText("current-year", String(new Date().getFullYear()));
})();
