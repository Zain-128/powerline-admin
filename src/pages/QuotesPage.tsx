import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useGetQuotesQuery, useUpdateQuoteStatusMutation } from "@/store/adminApi";
import { TableSkeleton } from "@/components/Skeleton";
import Pagination from "@/components/Pagination";
import QuoteDetails, { receivedAt } from "@/components/QuoteDetails";
import { useToast, getErrorMessage } from "@/components/Toast";

const statuses = ["new", "contacted", "quoted", "won", "lost"];

export default function QuotesPage() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isLoading } = useGetQuotesQuery({
    page,
  });
  const quotes = Array.isArray(data) ? data : (data?.items ?? []);
  const totalPages = data?.totalPages ?? 1;
  const [updateStatus] = useUpdateQuoteStatusMutation();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">Quotes / RFQ</h1>
          <p className="text-sm text-muted">Inbound bulk-quote and enterprise RFQ form submissions. Open one to see its full details.</p>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton cols={7} rows={5} className="mt-6" />
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
          <table className="w-full text-sm">
            <thead className="bg-page text-left text-muted">
              <tr>
                <th className="px-4 py-3">Name / Contact</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Part #</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {quotes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-muted">
                    No quote requests match this filter.
                  </td>
                </tr>
              ) : (
                quotes.map((quote) => {
                  const open = openId === quote.id;
                  const Arrow = open ? ChevronDown : ChevronRight;
                  return (
                  <Fragment key={quote.id}>
                  <tr
                    className="cursor-pointer border-t border-line hover:bg-slate-50/50 transition"
                    onClick={() => setOpenId(open ? null : quote.id)}
                  >
                    <td className="px-4 py-3">
                      <button type="button" aria-expanded={open} className="flex items-start gap-2 text-left">
                        <Arrow size={16} className="mt-0.5 shrink-0 text-brand" />
                        <span>
                          <span className="block font-semibold text-navy">{quote.name}</span>
                          <span className="block text-xs text-muted">{quote.email}</span>
                          <span className="block text-xs font-semibold text-brand">
                            {open ? "Hide details" : "View details"}
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{quote.company || "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-navy">{quote.partNumber || "—"}</td>
                    <td className="px-4 py-3">{quote.quantity ?? "—"}</td>
                    <td className="px-4 py-3 font-semibold text-navy">
                      {quote.targetPrice != null ? `$${quote.targetPrice}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{receivedAt(quote)}</td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        className="rounded-lg border border-line px-2 py-1 text-xs"
                        value={quote.status}
                        onChange={async (e) => {
                          try {
                            await updateStatus({ id: quote.id, status: e.target.value }).unwrap();
                            toast("Quote status updated", "success");
                          } catch (err) {
                            toast(getErrorMessage(err, "Could not update quote status."), "error");
                          }
                        }}
                      >
                        {statuses.map((s) => (
                          <option key={s} value={s}>
                            {s.charAt(0).toUpperCase() + s.slice(1)}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                  {open ? (
                    <tr className="bg-page">
                      <td colSpan={7} className="px-4 py-5">
                        <QuoteDetails quote={quote} />
                      </td>
                    </tr>
                  ) : null}
                  </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
          <Pagination page={page} totalPages={totalPages} total={data?.total ?? 0} onChange={setPage} label="quotes" />
        </div>
      )}
    </div>
  );
}
