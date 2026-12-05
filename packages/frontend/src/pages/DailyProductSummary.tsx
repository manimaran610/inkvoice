import { Download, Printer } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, type DailyProductSummaryData } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTranslation } from "@/i18n";
import { todayIso } from "@/lib/date";
import { formatApiError } from "@/lib/format-api-error";

export default function DailyProductSummary() {
  const { t } = useTranslation();
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [date, setDate] = useState(todayIso);
  const [data, setData] = useState<DailyProductSummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!date) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    api
      .getDailyProductSummary(date)
      .then((response) => {
        if (active) setData(response.data);
      })
      .catch((e) => {
        if (!active) return;
        setData(null);
        setError(formatApiError(e, t));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [date, t]);

  const handlePrint = () => {
    const printArea = printAreaRef.current;
    if (printArea) {
      const pageWidth = ((210 - 10) * 96) / 25.4;
      const pageHeight = ((297 - 10) * 96) / 25.4;
      const numericColumnCount = Math.max(1, (data?.customers.length ?? 0) + 1);
      const columnWidth = (pageWidth * 0.65) / numericColumnCount;
      const fontSize = Math.max(5.5, Math.min(8, (8 * columnWidth) / 48));
      const headerCharsPerLine = Math.max(1, Math.floor(columnWidth / (fontSize * 0.7)));
      const longestCustomerName = Math.max(
        1,
        ...(data?.customers.map((customer) => customer.first_name.length) ?? []),
      );
      const headerLines = Math.ceil(longestCustomerName / headerCharsPerLine);
      const rowHeight = fontSize * 1.4 + 3;
      const contentHeight =
        (data?.rows.length ?? 0) * rowHeight + headerLines * rowHeight + rowHeight * 2 + 32;
      const scale = Math.min(1, pageHeight / contentHeight);

      printArea.style.setProperty("--summary-print-font-size", `${fontSize}pt`);
      printArea.style.setProperty("--summary-print-scale", String(scale));
      printArea.style.setProperty("--summary-print-width", `${100 / scale}%`);
      window.addEventListener(
        "afterprint",
        () => {
          printArea.style.removeProperty("--summary-print-font-size");
          printArea.style.removeProperty("--summary-print-scale");
          printArea.style.removeProperty("--summary-print-width");
        },
        { once: true },
      );
    }

    window.print();
  };

  return (
    <div ref={printAreaRef} className="daily-product-summary space-y-4">
      <div className="print-hide flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{t("reports.daily_product_summary")}</h1>
      </div>

      {date && (
        <p className="print-only">
          {t("reports.summary_date").toUpperCase()}:
          {`${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`}
        </p>
      )}

      <Card className="print-hide">
        <CardContent className="flex flex-wrap items-end gap-3 pt-5">
          <div className="space-y-1.5">
            <label htmlFor="product-summary-date" className="text-sm font-medium">
              {t("reports.summary_date")}
            </label>
            <Input
              id="product-summary-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="w-auto"
            />
          </div>
          <Button
            variant="default"
            onClick={() => window.open(api.dailyProductSummaryXlsxUrl(date), "_blank")}
            disabled={!date || loading}
          >
            <Download className="mr-2 h-4 w-4" />
            {t("reports.export_xlsx")}
          </Button>
          <Button variant="outline" onClick={handlePrint} disabled={!data || loading || !!error}>
            <Printer className="mr-2 h-4 w-4" />
            {t("invoices.print")}
          </Button>
        </CardContent>
      </Card>

      {loading && (
        <div className="print-hide py-8 text-center text-sm text-muted-foreground" role="status">
          {t("common.loading")}
        </div>
      )}
      {error && (
        <div
          className="print-hide rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </div>
      )}
      {!loading &&
        !error &&
        data &&
        (data.rows.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            {t("reports.no_summary_for_date")}
          </div>
        ) : (
          <div className="summary-table overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="summary-print-only-cell summary-serial-cell">
                    {t("reports.print_serial_number")}
                  </TableHead>
                  <TableHead className="summary-screen-only-cell">{t("reports.product")}</TableHead>
                  <TableHead className="summary-print-only-cell font-semibold uppercase">
                    {t("reports.print_product_name")}
                  </TableHead>
                  {data.customers.map((customer) => (
                    <TableHead
                      key={customer.id}
                      className="summary-customer-header text-right font-semibold uppercase"
                    >
                      {customer.first_name}
                    </TableHead>
                  ))}
                  <TableHead className="summary-screen-only-cell summary-customer-header text-right">
                    {t("reports.total_quantity")}
                  </TableHead>
                  <TableHead className="summary-print-only-cell summary-customer-header text-right font-semibold uppercase">
                    {t("common.total")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((row, rowIndex) => (
                  <TableRow key={row.product_name}>
                    <TableCell className="summary-print-only-cell summary-serial-cell">
                      {rowIndex + 1}
                    </TableCell>
                    <TableCell className="summary-product-name font-semibold uppercase">
                      {row.product_name}
                    </TableCell>
                    {row.quantities.map((quantity, index) => (
                      <TableCell
                        key={data.customers[index].id}
                        className="summary-number-cell text-right tabular-nums"
                      >
                        {quantity || "—"}
                      </TableCell>
                    ))}
                    <TableCell className="summary-number-cell text-right font-medium tabular-nums">
                      {row.total_quantity}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="summary-print-only-cell summary-serial-cell" />
                  <TableCell className="summary-screen-only-cell">
                    {t("reports.total_quantity")}
                  </TableCell>
                  <TableCell className="summary-print-only-cell font-semibold uppercase">
                    {t("common.total")}
                  </TableCell>
                  {data.customer_totals.map((quantity, index) => (
                    <TableCell
                      key={data.customers[index].id}
                      className="summary-number-cell text-right tabular-nums"
                    >
                      {quantity}
                    </TableCell>
                  ))}
                  <TableCell className="summary-number-cell text-right tabular-nums">
                    {data.total_quantity}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        ))}
    </div>
  );
}
