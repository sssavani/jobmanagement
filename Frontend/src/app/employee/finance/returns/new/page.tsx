'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/ui/PageHeader';
import { BackButton } from '@/components/ui/BackButton';
import { createMyReturn, fetchMyBalance } from '@/lib/api/finance';
import { formatMoney } from '@/lib/format';
import { getApiErrorMessage } from '@/lib/errors';

export default function NewMyCashReturnPage() {
  const router = useRouter();
  const [availableBalance, setAvailableBalance] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    amount: '',
    returnDate: '',
    notes: '',
  });

  useEffect(() => {
    setForm((f) =>
      f.returnDate ? f : { ...f, returnDate: new Date().toISOString().slice(0, 10) },
    );
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const balance = await fetchMyBalance();
        setAvailableBalance(balance.availableBalance);
      } catch (e) {
        toast.error(getApiErrorMessage(e));
      }
    })();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createMyReturn({
        amount: Number(form.amount),
        returnDate: form.returnDate,
        notes: form.notes || undefined,
      });
      toast.success('Cash return submitted');
      router.push('/employee/finance/returns');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Return cash"
        subtitle="Return unused cash to admin"
        actions={<BackButton href="/employee/finance/returns" />}
      />
      {availableBalance != null ? (
        <p className="text-muted mb-3">
          Available balance: <strong>{formatMoney(availableBalance)}</strong>
        </p>
      ) : null}
      <Card className="border-0 shadow-sm">
        <Card.Body>
          <Form onSubmit={submit}>
            <div className="row g-3">
              <div className="col-md-6">
                <Form.Label>Amount</Form.Label>
                <Form.Control
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div className="col-md-6">
                <Form.Label>Date</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={form.returnDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, returnDate: e.target.value }))
                  }
                />
              </div>
              <div className="col-md-6">
                <Form.Label>Notes</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="d-flex gap-2 mt-4">
              <Button
                type="submit"
                disabled={saving || !form.amount || !form.returnDate}
              >
                {saving ? 'Saving…' : 'Submit return'}
              </Button>
              <Button
                type="button"
                variant="outline-secondary"
                onClick={() => router.push('/employee/finance/returns')}
              >
                Back
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </>
  );
}
