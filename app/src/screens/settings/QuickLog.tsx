import { Page, Toggle } from '../../components/ui';
import { useNotificationSetting } from '../../platform/useNotificationSetting';
import { activityName } from '../../state/selectors';
import { useStore } from '../../state/store';

export function QuickLog() {
  const { data, dispatch } = useStore();
  const { request, notice } = useNotificationSetting();
  const on = data.settings.quickNotification;

  return (
    <Page title="Quick logging">
      <p className="lede">Reaching for an app to say you didn’t reach for your phone is a strange thing. This keeps it short.</p>
      <div className="group">
        <Toggle
          label="Record from notifications"
          hint="A quiet notification with “Resisted” and “Gave in” buttons"
          checked={on}
          onChange={(quickNotification) => { dispatch({ type: 'settings', patch: { quickNotification } }); void request(quickNotification); }}
        />
      </div>
      {notice && <p className="quote">{notice}</p>}
      <p className="muted">{data.selectedActivityId ? `Records go to ${activityName(data, data.selectedActivityId)}, whichever is chosen on Today.` : 'Add an activity first, so there is something to record against.'}</p>
      <p className="note">A button opens Mettle just long enough to save the record.</p>
    </Page>
  );
}
