import type { Dispatch, SetStateAction } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';
import { Input } from '@/modules/shared/components/ui/input';
import { Label } from '@/modules/shared/components/ui/label';
import { Switch } from '@/modules/shared/components/ui/switch';
import {
  validateEmailInput,
  type NotificationDraft,
} from '@/modules/shared/utils/notificationDraft';

interface NotificationSettingsFieldsProps {
  idPrefix: string;
  helperText?: string;
  draft: NotificationDraft;
  onChange: Dispatch<SetStateAction<NotificationDraft>>;
}

export function NotificationSettingsFields({
  idPrefix,
  helperText,
  draft,
  onChange,
}: NotificationSettingsFieldsProps) {
  const handleAddEmail = () => {
    const result = validateEmailInput(draft.emailInput, draft.emails);
    if (result.error) {
      onChange((prev) => ({ ...prev, emailError: result.error ?? '' }));
      return;
    }
    if (!result.email) return;
    onChange((prev) => ({
      ...prev,
      emails: [...prev.emails, result.email!],
      emailInput: '',
      emailError: '',
      emailSwitchError: '',
    }));
  };

  return (
    <div className="space-y-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
      <div className="space-y-0.5">
        <p className="text-xs font-semibold text-slate-800">Alert Notifications</p>
        {helperText && <p className="text-xs font-medium text-slate-600">{helperText}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-email`} className="text-xs">
          Emails (max 5)
        </Label>
        <div className="flex gap-2">
          <Input
            id={`${idPrefix}-email`}
            type="email"
            placeholder="ops@example.com"
            value={draft.emailInput}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, emailInput: e.target.value, emailError: '' }))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddEmail();
              }
            }}
          />
          <Button type="button" variant="outline" size="sm" onClick={handleAddEmail}>
            Add
          </Button>
        </div>
        {draft.emailError && <p className="text-xs text-red-600">{draft.emailError}</p>}
        {draft.emails.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {draft.emails.map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-800"
              >
                {email}
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      emails: prev.emails.filter((e) => e !== email),
                      emailError: '',
                    }))
                  }
                  className="text-slate-400 hover:text-red-600 cursor-pointer"
                  aria-label={`Remove ${email}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-mobile`} className="text-xs">
          Mobile Number
        </Label>
        <Input
          id={`${idPrefix}-mobile`}
          placeholder="e.g. +919876543211"
          value={draft.mobile}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              mobile: e.target.value,
              mobileError: '',
              smsSwitchError: '',
            }))
          }
        />
        {draft.mobileError && <p className="text-xs text-red-600">{draft.mobileError}</p>}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2">
            <span className="text-xs font-medium text-slate-700">Email alerts</span>
            <Switch
              checked={draft.emailNotificationEnabled}
              disabled={!draft.emailNotificationEnabled && draft.emails.length === 0}
              onCheckedChange={(checked) =>
                onChange((prev) => ({
                  ...prev,
                  emailNotificationEnabled: checked,
                  emailSwitchError: '',
                }))
              }
            />
          </div>
          {draft.emailSwitchError && (
            <p className="text-xs font-medium text-red-700">{draft.emailSwitchError}</p>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2">
            <span className="text-xs font-medium text-slate-700">SMS alerts</span>
            <Switch
              checked={draft.smsNotificationEnabled}
              disabled={!draft.smsNotificationEnabled && !draft.mobile.trim()}
              onCheckedChange={(checked) =>
                onChange((prev) => ({
                  ...prev,
                  smsNotificationEnabled: checked,
                  smsSwitchError: '',
                }))
              }
            />
          </div>
          {draft.smsSwitchError && (
            <p className="text-xs font-medium text-red-700">{draft.smsSwitchError}</p>
          )}
        </div>
      </div>
    </div>
  );
}
