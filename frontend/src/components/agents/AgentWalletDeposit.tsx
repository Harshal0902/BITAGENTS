"use client";

import { useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { explorerUrlForSignature } from "@/lib/dcaActionResults";
import { sendSolTransfer } from "@/lib/solana";

export function AgentWalletDeposit({
  destination,
  disabled,
  cluster,
  onDeposited,
}: {
  destination: string;
  disabled?: boolean;
  cluster?: string;
  onDeposited?: () => void;
}) {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const [amount, setAmount] = useState("0.01");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);

  async function deposit() {
    if (!publicKey) {
      setError("Connect your wallet first.");
      return;
    }
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter a SOL amount greater than 0.");
      return;
    }
    setBusy(true);
    setError(null);
    setSignature(null);
    try {
      const sig = await sendSolTransfer({
        connection,
        from: publicKey,
        to: new PublicKey(destination),
        amountSol: parsed,
        sendTransaction,
      });
      setSignature(sig);
      onDeposited?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deposit failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-2 border-t border-grid pt-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        Deposit SOL from connected wallet
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          inputMode="decimal"
          disabled={disabled || busy}
          className="w-full border border-grid bg-surface/40 px-3 py-2 font-mono text-xs text-foreground outline-none focus:border-signal sm:w-32"
          aria-label="SOL amount"
        />
        <button
          type="button"
          disabled={disabled || busy || !publicKey}
          onClick={() => void deposit()}
          className="border border-signal/50 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-signal disabled:opacity-40"
        >
          {busy ? "Depositing…" : "Deposit"}
        </button>
      </div>
      {error && <p className="font-mono text-[11px] text-warn">{error}</p>}
      {signature && (
        <a
          href={explorerUrlForSignature(signature, cluster)}
          target="_blank"
          rel="noreferrer"
          className="block truncate font-mono text-[11px] text-foreground underline"
        >
          {signature}
        </a>
      )}
    </div>
  );
}
