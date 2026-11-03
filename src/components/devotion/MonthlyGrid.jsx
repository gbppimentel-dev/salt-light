import { format } from "date-fns";
import { CalendarGrid } from "@/components/ui/DatePicker";
export default function MonthlyGrid({
  devotions = [],
  completedDates = [],
  value,
  onSelect = () => {},
}) {
  const markers = [...completedDates, ...devotions.map((entry) => entry.date)].reduce(
    (all, date) => {
      all[date] = 1;
      return all;
    },
    {},
  );
  return (
    <div className="journal-calendar">
      <CalendarGrid
        value={value}
        onChange={onSelect}
        markers={markers}
        maxDate={format(new Date(), "yyyy-MM-dd")}
        label="Devotion calendar"
      />
      <div className="journal-calendar-legend">
        <i />
        <span>A Reflection Saved</span>
        <small>{Object.keys(markers).length} entries</small>
      </div>
    </div>
  );
}
