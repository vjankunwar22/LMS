import { useState, useEffect } from "react";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  Settings as SettingsIcon,
  Save,
  CheckCircle,
  Building2,
} from "lucide-react";
import { toast } from "sonner";

export default function Settings() {
  const { data: settingsList, isLoading } = trpc.settings.list.useQuery();
  const utils = trpc.useUtils();
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settingsList) {
      const map: Record<string, string> = {};
      settingsList.forEach((s) => {
        map[s.key] = s.value ?? "";
      });
      setValues(map);
    }
  }, [settingsList]);

  const updateMutation = trpc.settings.updateBulk.useMutation({
    onSuccess: () => {
      utils.settings.list.invalidate();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      toast.success("Settings saved");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSave = () => {
    const updates = Object.entries(values).map(([key, value]) => ({ key, value }));
    updateMutation.mutate(updates);
  };

  const settingGroups = [
    {
      label: "Library Information",
      icon: Building2,
      keys: ["library_name"],
    },
    {
      label: "Borrowing Rules",
      icon: SettingsIcon,
      keys: ["max_books_student", "max_books_teacher", "max_books_staff", "borrow_period_days"],
    },
    {
      label: "Fines & Reservations",
      icon: SettingsIcon,
      keys: ["fine_per_day", "fine_limit", "reservation_expiry_days"],
    },
  ];

  const labels: Record<string, string> = {
    library_name: "Library Name",
    max_books_student: "Max Books (Student)",
    max_books_teacher: "Max Books (Teacher)",
    max_books_staff: "Max Books (Staff)",
    borrow_period_days: "Borrow Period (Days)",
    fine_per_day: "Late Fine Per Day ($)",
    fine_limit: "Fine Limit ($)",
    reservation_expiry_days: "Reservation Expiry (Days)",
  };

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Settings</h1>
            <p className="text-sm text-zinc-500 mt-1">
              Configure library system parameters
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="flex items-center gap-2 px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {saved && (
          <div className="mb-4 flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            Settings saved successfully
          </div>
        )}

        {isLoading ? (
          <div className="space-y-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-40 bg-zinc-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {settingGroups.map((group) => (
              <div key={group.label} className="bg-white border border-zinc-200 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-5">
                  <group.icon className="w-4 h-4 text-zinc-600" />
                  <h2 className="text-sm font-bold text-zinc-900">{group.label}</h2>
                </div>

                <div className="space-y-4">
                  {group.keys.map((key) => {
                    const setting = settingsList?.find((s) => s.key === key);
                    if (!setting) return null;

                    return (
                      <div key={key}>
                        <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                          {labels[key] ?? setting.label ?? key}
                        </label>
                        <input
                          type={key.includes("days") || key.includes("max") || key.includes("fine") ? "number" : "text"}
                          value={values[key] ?? ""}
                          onChange={(e) => setValues({ ...values, [key]: e.target.value })}
                          className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                        />
                        {setting.description && (
                          <p className="text-[10px] text-zinc-400 mt-1">{setting.description}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
