"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronLeft,
  Flame,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "@/components/cart/CartProvider";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { useToast } from "@/components/ui/Toast";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { api } from "@/lib/api";
import { faDigits, formatToman } from "@/lib/format";
import type { Product, User } from "@/lib/types";

type MenuGroupId = "products" | "help" | null;

const productMenu = [
  { href: "/products", label: "همه محصولات", desc: "مشاهده کامل کاتالوگ و موجودی زنده", icon: ShoppingBag },
  { href: "/finder", label: "انتخاب هوشمند اکانت", desc: "پیدا کردن بهترین ابزار در ۲۰ ثانیه", icon: Sparkles },
  { href: "/deals", label: "پیشنهادهای ویژه", desc: "تخفیف‌های فعال و به‌صرفه‌ترین پلن‌ها", icon: Flame },
  { href: "/compare", label: "مقایسه اکانت‌ها", desc: "ChatGPT، Claude، Cursor و بیشتر کنار هم", icon: Scale },
  { href: "/teams", label: "خرید سازمانی", desc: "پلن‌های تیمی با تخفیف پلکانی", icon: Building2 },
];

const helpMenu = [
  { href: "/prompts", label: "پرامپت‌های آماده", desc: "مجموعه رایگان پرامپت‌های فارسی", icon: Sparkles },
  { href: "/guides", label: "راهنمای خرید و OTP", desc: "آموزش قدم‌به‌قدم خرید و دریافت کد", icon: BookOpen },
  { href: "/faq", label: "سوالات متداول", desc: "پاسخ سریع به سوالات رایج", icon: HelpCircle },
  { href: "/warranty", label: "شرایط گارانتی", desc: "تعهد تعویض شفاف در طول اشتراک", icon: ShieldCheck },
  { href: "/status", label: "وضعیت سرویس‌ها", desc: "آپتایم تحویل آنی و موجودی انبار", icon: Activity },
  { href: "/contact", label: "تماس با ما", desc: "راه‌های ارتباطی و پشتیبانی", icon: MessageSquare },
];

const mobileSections = [
  {
    title: "فروشگاه",
    items: [
      { href: "/products", label: "همه محصولات" },
      { href: "/finder", label: "انتخاب هوشمند اکانت" },
      { href: "/deals", label: "پیشنهادهای ویژه" },
      { href: "/compare", label: "مقایسه اکانت‌ها" },
      { href: "/teams", label: "خرید سازمانی" },
      { href: "/blog", label: "وبلاگ" },
    ],
  },
  {
    title: "راهنما و اعتماد",
    items: [
      { href: "/prompts", label: "پرامپت‌های آماده فارسی" },
      { href: "/guides", label: "راهنمای خرید و OTP" },
      { href: "/faq", label: "سوالات متداول" },
      { href: "/warranty", label: "شرایط گارانتی" },
      { href: "/status", label: "وضعیت سرویس‌ها" },
      { href: "/about", label: "درباره ما" },
      { href: "/contact", label: "تماس با ما" },
    ],
  },
];

export function SiteHeader({ user: userProp }: { user?: User | null } = {}) {
  const { user: authUser } = useAuth();
  const { count: cartCount, hydrated: cartHydrated } = useCart();
  const user = userProp ?? authUser;
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<MenuGroupId>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const searchFormRef = useRef<HTMLFormElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const closeGroupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openMenuGroup = useCallback((group: Exclude<MenuGroupId, null>) => {
    if (closeGroupTimer.current) {
      clearTimeout(closeGroupTimer.current);
      closeGroupTimer.current = null;
    }
    setOpenGroup(group);
  }, []);

  const scheduleCloseGroup = useCallback(() => {
    if (closeGroupTimer.current) clearTimeout(closeGroupTimer.current);
    closeGroupTimer.current = setTimeout(() => setOpenGroup(null), 160);
  }, []);

  useEffect(() => {
    return () => {
      if (closeGroupTimer.current) clearTimeout(closeGroupTimer.current);
    };
  }, []);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  useFocusTrap(menuOpen, sheetRef, closeMenu);
  useFocusTrap(searchOpen, searchFormRef, closeSearch);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
    setOpenGroup(null);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpenGroup(null);
        setAccountOpen(false);
        setSearchOpen((prev) => !prev);
      }
      if (event.key === "Escape") {
        setOpenGroup(null);
        setAccountOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!accountOpen && !openGroup) return;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (accountOpen && accountRef.current && !accountRef.current.contains(target)) setAccountOpen(false);
      if (openGroup && navRef.current && !navRef.current.contains(target)) setOpenGroup(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [accountOpen, openGroup]);

  useEffect(() => {
    if (!searchOpen) return;
    setOpenGroup(null);
    setAccountOpen(false);
    const timer = setTimeout(() => searchInput.current?.focus(), 40);
    if (!catalogLoaded) {
      api
        .products()
        .then((items) => {
          setCatalog(items);
          setCatalogLoaded(true);
        })
        .catch(() => setCatalogLoaded(true));
    }
    return () => clearTimeout(timer);
  }, [searchOpen, catalogLoaded]);

  const trimmedQuery = query.trim().toLowerCase();
  const searchResults = trimmedQuery
    ? catalog.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmedQuery) ||
          p.brand.toLowerCase().includes(trimmedQuery) ||
          p.tagline.toLowerCase().includes(trimmedQuery) ||
          p.plans.some((pl) => pl.name.toLowerCase().includes(trimmedQuery)),
      )
    : catalog.slice(0, 4);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAccountOpen(false);
    toast("از حساب خارج شدید", "info");
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[300] px-3 pt-3 sm:px-5 sm:pt-4">
        <div
          className={`mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-3 rounded-full px-2.5 transition-all duration-500 sm:h-16 sm:px-3 ${
            scrolled ? "glass-strong" : "glass"
          }`}
        >
          <Logo className="ps-2" />

          <nav ref={navRef} className="relative hidden items-center gap-0.5 lg:flex" aria-label="ناوبری اصلی">
            <div
              className="relative"
              onMouseEnter={() => openMenuGroup("products")}
              onMouseLeave={scheduleCloseGroup}
            >
              <button
                type="button"
                aria-expanded={openGroup === "products"}
                onClick={() => (openGroup === "products" ? setOpenGroup(null) : openMenuGroup("products"))}
                className={`inline-flex h-10 items-center gap-1 rounded-full px-3.5 text-sm font-medium transition-all ${
                  isActive("/products") || isActive("/deals") || isActive("/teams")
                    ? "bg-[var(--card-bg)] text-ink shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                    : "text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink"
                }`}
              >
                محصولات
                <ChevronDown
                  className={`size-3.5 transition-transform duration-200 ${openGroup === "products" ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
              <AnimatePresence>
                {openGroup === "products" ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute start-0 top-full w-[420px] pt-3"
                  >
                    <div className="glass-strong rounded-[26px] p-2.5">
                      <div className="grid grid-cols-1 gap-1">
                        {productMenu.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setOpenGroup(null)}
                            className="flex items-start gap-3 rounded-[18px] p-3 transition-colors hover:bg-[var(--surface-2)]"
                          >
                            <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-ice/12 text-ice">
                              <item.icon className="size-[18px]" aria-hidden />
                            </span>
                            <span>
                              <span className="block text-sm font-bold text-ink">{item.label}</span>
                              <span className="mt-0.5 block text-xs text-ink-faint">{item.desc}</span>
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <Link
              href="/deals"
              aria-current={isActive("/deals") ? "page" : undefined}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-all ${
                isActive("/deals")
                  ? "bg-[var(--card-bg)] text-ink shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                  : "text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink"
              }`}
            >
              <Flame className="size-3.5 text-amber" aria-hidden />
              تخفیف‌ها
            </Link>

            <Link
              href="/compare"
              aria-current={isActive("/compare") ? "page" : undefined}
              className={`rounded-full px-3.5 py-2 text-sm font-medium transition-all ${
                isActive("/compare")
                  ? "bg-[var(--card-bg)] text-ink shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                  : "text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink"
              }`}
            >
              مقایسه
            </Link>

            <Link
              href="/blog"
              aria-current={isActive("/blog") ? "page" : undefined}
              className={`rounded-full px-3.5 py-2 text-sm font-medium transition-all ${
                isActive("/blog")
                  ? "bg-[var(--card-bg)] text-ink shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                  : "text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink"
              }`}
            >
              وبلاگ
            </Link>

            <div
              className="relative"
              onMouseEnter={() => openMenuGroup("help")}
              onMouseLeave={scheduleCloseGroup}
            >
              <button
                type="button"
                aria-expanded={openGroup === "help"}
                onClick={() => (openGroup === "help" ? setOpenGroup(null) : openMenuGroup("help"))}
                className={`inline-flex h-10 items-center gap-1 rounded-full px-3.5 text-sm font-medium transition-all ${
                  ["/guides", "/faq", "/warranty", "/status", "/about", "/contact"].some(isActive)
                    ? "bg-[var(--card-bg)] text-ink shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
                    : "text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink"
                }`}
              >
                راهنما
                <ChevronDown
                  className={`size-3.5 transition-transform duration-200 ${openGroup === "help" ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
              <AnimatePresence>
                {openGroup === "help" ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute end-0 top-full w-[500px] pt-3"
                  >
                    <div className="glass-strong rounded-[26px] p-2.5">
                      <div className="grid grid-cols-2 gap-1">
                        {helpMenu.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setOpenGroup(null)}
                            className="flex items-start gap-2.5 rounded-[18px] p-3 transition-colors hover:bg-[var(--surface-2)]"
                          >
                            <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-ice/10 text-ice">
                              <item.icon className="size-4" aria-hidden />
                            </span>
                            <span>
                              <span className="block text-[13px] font-bold text-ink">{item.label}</span>
                              <span className="mt-0.5 block text-[11px] leading-5 text-ink-faint">{item.desc}</span>
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setOpenGroup(null);
                setAccountOpen(false);
                setSearchOpen(true);
              }}
              aria-label="جستجو در محصولات (Ctrl+K)"
              className="press flex h-11 items-center gap-2 rounded-full px-3 text-ink-muted transition-colors hover:bg-[var(--surface-2)] hover:text-ink"
            >
              <Search className="size-[18px]" aria-hidden />
              <span className="hidden rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-ink-faint xl:inline-block">
                ⌘K
              </span>
            </button>

            <Link
              href="/cart"
              aria-label={cartHydrated && cartCount > 0 ? `سبد خرید (${faDigits(cartCount)} عدد)` : "سبد خرید"}
              className="press relative grid size-11 place-items-center rounded-full text-ink-muted transition-colors hover:bg-[var(--surface-2)] hover:text-ink"
            >
              <ShoppingBag className="size-[18px]" aria-hidden />
              {cartHydrated && cartCount > 0 ? (
                <span className="tabular absolute end-1.5 top-1.5 grid min-w-[18px] h-[18px] place-items-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold leading-none text-white shadow-sm">
                  {faDigits(cartCount)}
                </span>
              ) : null}
            </Link>

            <div className="hidden lg:block">
              <ThemeToggle />
            </div>

            {user ? (
              <div className="relative hidden lg:block" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label={`حساب ${user.first_name ?? user.email ?? "کاربر"}`}
                  className="press flex h-11 items-center gap-2 rounded-full bg-[var(--surface-2)] pe-3 ps-1.5 text-sm font-medium text-ink transition-colors hover:bg-[var(--fill)]"
                >
                  <span className="grid size-8 place-items-center rounded-full bg-[linear-gradient(145deg,#3aa0ff,#5856d6)] text-sm font-bold text-white">
                    {(user.first_name ?? user.email ?? "ک").slice(0, 1)}
                  </span>
                  <span className="max-w-24 truncate">{user.first_name ?? "حساب من"}</span>
                </button>

                <AnimatePresence>
                  {accountOpen ? (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      role="menu"
                      className="glass-strong absolute end-0 top-full mt-2 w-60 rounded-[22px] p-2"
                    >
                      <div className="px-3 py-2">
                        <p className="truncate text-sm font-semibold text-ink">{user.first_name ?? "کاربر هوش کارت"}</p>
                        <p className="ltr-isolate mt-0.5 truncate text-left text-xs text-ink-faint">
                          {user.email ?? user.telegram_username ?? ""}
                        </p>
                      </div>
                      <div className="my-1 h-px bg-[var(--separator)]" />
                      {[
                        { href: "/dashboard", label: "داشبورد", icon: LayoutDashboard },
                        { href: "/dashboard/orders", label: "سفارش‌های من", icon: Package },
                        { href: "/dashboard/wallet", label: "کیف پول", icon: Wallet },
                        ...(user.is_admin ? [{ href: "/admin", label: "پنل ادمین", icon: Shield }] : []),
                      ].map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          className="flex h-11 items-center gap-2.5 rounded-[14px] px-3 text-sm text-ink-muted transition-colors hover:bg-[var(--surface-2)] hover:text-ink"
                        >
                          <item.icon className="size-4" aria-hidden />
                          {item.label}
                        </Link>
                      ))}
                      <div className="my-1 h-px bg-[var(--separator)]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={logout}
                        className="flex h-11 w-full items-center gap-2.5 rounded-[14px] px-3 text-sm text-rose transition-colors hover:bg-rose/10"
                      >
                        <LogOut className="size-4" aria-hidden />
                        خروج از حساب
                      </button>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden items-center gap-1.5 lg:flex">
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center rounded-full px-4 text-sm font-medium text-ink-muted transition-colors hover:bg-[var(--surface-2)] hover:text-ink"
                >
                  ورود
                </Link>
                <Button href="/products" size="sm">
                  <Sparkles className="size-4" aria-hidden />
                  شروع خرید
                </Button>
              </div>
            )}

            <button
              ref={menuButton}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="باز کردن منو"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="press grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-[var(--surface-2)] lg:hidden"
            >
              {user ? (
                <span className="grid size-8 place-items-center rounded-full bg-[linear-gradient(145deg,#3aa0ff,#5856d6)] text-sm font-bold text-white">
                  {(user.first_name ?? user.email ?? "ک").slice(0, 1)}
                </span>
              ) : (
                <Menu className="size-5" aria-hidden />
              )}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen ? (
          <div className="fixed inset-0 z-[400] lg:hidden" role="dialog" aria-modal="true" aria-label="منوی موبایل">
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              type="button"
              aria-label="بستن منو"
              className="absolute inset-0 bg-black/35 backdrop-blur-sm"
              onClick={closeMenu}
            />
            <motion.div
              ref={sheetRef}
              id="mobile-menu"
              tabIndex={-1}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="sheet-blur safe-bottom absolute inset-x-2 bottom-2 max-h-[88dvh] overflow-y-auto rounded-[30px] p-4 outline-none"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[var(--separator-strong)]" aria-hidden />
              <div className="flex items-center justify-between px-2 pb-3">
                <p className="text-lg font-bold text-ink">منوی هوش کارت</p>
                <button
                  type="button"
                  onClick={closeMenu}
                  aria-label="بستن منو"
                  className="press grid size-11 place-items-center rounded-full bg-[var(--surface-2)] text-ink-muted"
                >
                  <X className="size-5" aria-hidden />
                </button>
              </div>

              <div className="space-y-4">
                {mobileSections.map((section) => (
                  <div key={section.title}>
                    <p className="mb-1.5 px-3 text-xs font-semibold text-ink-faint">{section.title}</p>
                    <nav className="space-y-0.5" aria-label={section.title}>
                      {section.items.map((link) => {
                        const active = isActive(link.href);
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            aria-current={active ? "page" : undefined}
                            className={`flex h-11 items-center justify-between rounded-[14px] px-4 text-[15px] font-medium transition-colors ${
                              active
                                ? "bg-[var(--surface-2)] text-ink"
                                : "text-ink-muted hover:bg-[var(--surface-2)] hover:text-ink"
                            }`}
                          >
                            {link.label}
                            <ChevronLeft className="size-4 text-ink-faint" aria-hidden />
                          </Link>
                        );
                      })}
                    </nav>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-[18px] bg-[var(--surface-2)] px-4 py-3">
                <span className="text-sm font-medium text-ink">تم نمایش</span>
                <ThemeToggle large />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {user ? (
                  <>
                    <Button href="/dashboard" className="col-span-2">
                      <LayoutDashboard className="size-4" aria-hidden />
                      داشبورد
                    </Button>
                    <Button variant="secondary" onClick={logout} className="col-span-2">
                      <LogOut className="size-4" aria-hidden />
                      خروج از حساب
                    </Button>
                  </>
                ) : (
                  <>
                    <Button href="/login?next=/products" variant="secondary">
                      ورود
                    </Button>
                    <Button href="/products">شروع خرید</Button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {searchOpen ? (
          <div className="fixed inset-0 z-[450]" role="dialog" aria-modal="true" aria-label="جستجو">
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              type="button"
              aria-label="بستن جستجو"
              className="absolute inset-0 bg-black/35 backdrop-blur-sm"
              onClick={closeSearch}
            />
            <motion.form
              ref={searchFormRef}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={submitSearch}
              className="glass-strong absolute inset-x-3 top-4 mx-auto max-w-xl overflow-hidden rounded-[28px] sm:top-20"
              role="search"
            >
              <div className="flex items-center gap-2 p-2">
                <Search className="ms-3 size-5 shrink-0 text-ink-faint" aria-hidden />
                <input
                  ref={searchInput}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  type="search"
                  placeholder="جستجو در محصولات (مثلاً ChatGPT، Claude، Cursor)…"
                  aria-label="جستجو در محصولات"
                  className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-faint"
                />
                <button
                  type="submit"
                  className="press h-11 shrink-0 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-white"
                >
                  جستجو
                </button>
                <button
                  type="button"
                  onClick={closeSearch}
                  aria-label="بستن جستجو"
                  className="press grid size-11 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-ink-muted"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>

              <div className="border-t border-[var(--separator)] p-2">
                <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold text-ink-faint">
                  {trimmedQuery ? `نتایج جستجو (${faDigits(searchResults.length)})` : "پرفروش‌ترین اکانت‌ها"}
                </p>
                {searchResults.length > 0 ? (
                  <ul className="max-h-[55dvh] space-y-0.5 overflow-y-auto">
                    {searchResults.slice(0, 6).map((product) => (
                      <li key={product.id}>
                        <Link
                          href={`/products/${product.slug}`}
                          onClick={closeSearch}
                          className="flex items-center justify-between gap-3 rounded-[18px] px-3 py-2.5 transition-colors hover:bg-[var(--surface-2)]"
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span
                              className="grid size-10 shrink-0 place-items-center rounded-[13px] text-white"
                              style={{ background: product.accent }}
                            >
                              <BrandMark brand={product.brand} accent="#ffffff" className="size-5" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-bold text-ink">
                                <bdi dir="ltr">{product.name}</bdi>
                              </span>
                              <span className="mt-0.5 flex items-center gap-2 text-xs text-ink-faint">
                                <bdi dir="ltr">{product.brand}</bdi>
                                <span aria-hidden>·</span>
                                <span className={product.stock > 0 ? "text-mint" : "text-ink-faint"}>
                                  {product.stock > 0 ? `${faDigits(product.stock)} موجود` : "ناموجود"}
                                </span>
                              </span>
                            </span>
                          </span>
                          <span className="tabular shrink-0 text-left text-xs font-bold text-ink">
                            از {formatToman(product.min_price_irr)}
                            <span className="ms-1 font-medium text-ink-muted">تومان</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-3 py-6 text-center text-sm text-ink-muted">
                    {catalogLoaded ? "محصولی با این عبارت پیدا نشد." : "در حال بارگذاری محصولات…"}
                  </p>
                )}
              </div>
            </motion.form>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
