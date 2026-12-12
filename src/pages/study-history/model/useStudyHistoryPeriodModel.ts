import { useSearchParams } from "react-router-dom";
import { changeStudyHistoryFilters } from "./actions/changeStudyHistoryFilters";
import { useStudyHistoryFormState } from "./useStudyHistoryFormState";

export function useStudyHistoryPeriodModel(range: { fields: { startDate: string; endDate: string }; maxDate: string }) {
  const [params, setParams] = useSearchParams();
  const form = useStudyHistoryFormState(range.fields, range.maxDate);

  return {
    form,
    // Render each filter change synchronously, so the next change starts from the URL this one wrote.
    selectPeriod: (days: 7 | 30 | 90) => setParams(changeStudyHistoryFilters(params, { days }), { flushSync: true }),
    submitRange: form.handleSubmit((values) =>
      setParams(changeStudyHistoryFilters(params, values), { flushSync: true })
    ),
  };
}
