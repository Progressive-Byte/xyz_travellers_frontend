export type AdminNavIcon =
  | "dashboard"
  | "applications"
  | "properties"
  | "bookings"
  | "homepage"
  | "destinations"
  | "commission"
  | "refunds";
export type AdminNavGroupKey = "Main";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: AdminNavIcon;
  group: AdminNavGroupKey;
  description: string;
};

export const adminNavigationItems: AdminNavItem[] = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: "dashboard",
    group: "Main",
    description: "Review admin priorities and jump into moderation or homepage curation.",
  },
  {
    label: "Host Applications",
    href: "/admin/host-applications",
    icon: "applications",
    group: "Main",
    description: "Approve or reject host applications using the documented admin review endpoint.",
  },
  {
    label: "Property Applications",
    href: "/admin/property-applications",
    icon: "properties",
    group: "Main",
    description: "Review draft, submitted, approved, and rejected properties from one compact moderation inventory.",
  },
  {
    label: "Bookings",
    href: "/admin/bookings",
    icon: "bookings",
    group: "Main",
    description: "Coordinate the guest booking lifecycle, review host and guest contact details, and update booking statuses.",
  },
  {
    label: "Refunds",
    href: "/admin/refunds",
    icon: "refunds",
    group: "Main",
    description: "Verify refunds returned by hosts and close or decline guest refund requests.",
  },
  {
    label: "Homepage Curation",
    href: "/admin/homepage-sections",
    icon: "homepage",
    group: "Main",
    description: "Manage homepage sections and curate approved properties into them.",
  },
  {
    label: "Quick Locations",
    href: "/admin/locations",
    icon: "destinations",
    group: "Main",
    description:
      "Manage quick-location pills, transport services and restaurants for public destination pages.",
  },
  {
    label: "Commission",
    href: "/admin/commission",
    icon: "commission",
    group: "Main",
    description: "Configure the active default commission used by guest payment confirmation.",
  },
];

export const adminNavigationGroups: AdminNavGroupKey[] = ["Main"];

export const isAdminNavItemActive = (pathname: string, href: string) => {
  if (href === "/admin") {
    return pathname === "/admin" || pathname === "/admin/dashboard";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
};

export const getAdminPageMeta = (pathname: string) => {
  const activeItem = adminNavigationItems.find((item) => isAdminNavItemActive(pathname, item.href));

  if (!activeItem) {
    return {
      title: "Admin Portal",
      subtitle: "Moderate hosts and properties, then curate homepage sections from one compact workspace.",
    };
  }

  return {
    title: activeItem.label,
    subtitle: activeItem.description,
  };
};
