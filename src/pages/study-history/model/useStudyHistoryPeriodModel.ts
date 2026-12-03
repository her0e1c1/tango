import { useSearchParams } from "react-router-dom";
import { changeStudyHistoryFilters } from "./actions/changeStudyHistoryFilters";
import { useStudyHistoryFormState } from "./useStudyHistoryFormState";

export function useStudyHistoryPeriodModel(range: { fields: { startDate: string; endDate: string }; maxDate: string }) {
  const [params, setParams] = useSearchParams();
  const form = useStudyHistoryFormState(range.fields, range.maxDate);

  return {
    form,
    selectPeriod: (days: 7 | 30 | 90) => setParams(changeStudyHistoryFilters(params, { days })),
    submitRange: form.handleSubmit((values) => setParams(changeStudyHistoryFilters(params, values))),
  };
}
