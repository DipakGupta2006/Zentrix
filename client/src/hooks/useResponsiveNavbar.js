import { useEffect, useState } from "react";

const useResponsiveNavbar = (headerRef, innerRef, menuRef) => {
  const [isWide, setIsWide] = useState(false);

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;

    if (!header || !inner || !menu) return undefined;

    let lastHeaderWidth = header.getBoundingClientRect().width;
    let rafId = null;

    const measure = (force = false) => {
      const currentWidth = header.getBoundingClientRect().width;
      const currentlyWide = header.classList.contains("is-wide");

      // Avoid layout thrash: when collapsed, remeasure only if header grew
      if (!force && !currentlyWide && currentWidth <= lastHeaderWidth) {
        lastHeaderWidth = currentWidth;
        return;
      }

      lastHeaderWidth = currentWidth;

      const wasOpen =
        !currentlyWide &&
        menu.hasAttribute("popover") &&
        menu.matches(":popover-open");

      header.classList.add("is-measuring");
      header.classList.add("is-wide");
      menu.removeAttribute("popover");

      const fits = inner.scrollWidth <= inner.clientWidth;

      if (fits) {
        setIsWide(true);
      } else {
        header.classList.remove("is-wide");
        menu.setAttribute("popover", "auto");
        setIsWide(false);

        if (wasOpen && typeof menu.showPopover === "function") {
          menu.showPopover();
        }
      }

      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        header.classList.remove("is-measuring");
      });
    };

    measure(true);

    const observer = new ResizeObserver(() => measure(false));
    observer.observe(header);
    observer.observe(menu);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [headerRef, innerRef, menuRef]);

  const closeMenu = () => {
    const menu = menuRef.current;
    if (
      !isWide &&
      menu?.hasAttribute("popover") &&
      menu.matches(":popover-open") &&
      typeof menu.hidePopover === "function"
    ) {
      menu.hidePopover();
    }
  };

  return { isWide, closeMenu };
};

export default useResponsiveNavbar;
