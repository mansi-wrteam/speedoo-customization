import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { BiWallet } from "react-icons/bi";
import { LocalizedLink } from "@/utils/localizedNav";
import { useMoney } from "@/components/profiledashboard/credit/useMoney";
import type { RootState } from "@/types/state";

const HeaderWalletBadge = () => {
  const money = useMoney();
  const balance = useSelector((state: RootState) => state.User.user?.balance);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <LocalizedLink href="/profile/wallet-credit" className="flex items-center gap-2">
      <span className="rounded-full bg-[var(--brand-background-subtle)] p-3">
        <BiWallet size={24} className="text-[var(--brand-foreground-default)]" />
      </span>
      <span className="text-base font-medium text-[var(--foreground-primary)]">{money(balance ?? 0)}</span>
    </LocalizedLink>
  );
};

export default HeaderWalletBadge;
