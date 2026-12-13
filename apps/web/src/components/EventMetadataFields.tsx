export interface EventMetadataFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAtLocal: string;
  ticketPrice: string;
}

interface EventMetadataFieldsProps {
  idPrefix: string;
  values: EventMetadataFormState;
  onChange: <K extends keyof EventMetadataFormState>(field: K, value: string) => void;
  inputClassName?: string;
}

export function EventMetadataFields({
  idPrefix,
  values,
  onChange,
  inputClassName = 'mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-950 transition focus:border-zinc-950 focus:bg-white focus:outline-none',
}: EventMetadataFieldsProps) {
  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-code`} className="block text-xs font-medium text-slate-700">
          Event Code
        </label>
        <input
          id={`${idPrefix}-code`}
          type="text"
          required
          placeholder="CONF-2027"
          value={values.eventCode}
          onChange={(e) => onChange('eventCode', e.target.value)}
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-name`} className="block text-xs font-medium text-slate-700">
          Name
        </label>
        <input
          id={`${idPrefix}-name`}
          type="text"
          required
          value={values.name}
          onChange={(e) => onChange('name', e.target.value)}
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-venue`} className="block text-xs font-medium text-slate-700">
          Venue
        </label>
        <input
          id={`${idPrefix}-venue`}
          type="text"
          required
          value={values.venue}
          onChange={(e) => onChange('venue', e.target.value)}
          className={inputClassName}
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-category`}
          className="block text-xs font-medium text-slate-700"
        >
          Category
        </label>
        <input
          id={`${idPrefix}-category`}
          type="text"
          required
          value={values.category}
          onChange={(e) => onChange('category', e.target.value)}
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-starts`} className="block text-xs font-medium text-slate-700">
          Starts At
        </label>
        <input
          id={`${idPrefix}-starts`}
          type="datetime-local"
          required
          value={values.startsAtLocal}
          onChange={(e) => onChange('startsAtLocal', e.target.value)}
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-price`} className="block text-xs font-medium text-slate-700">
          Price ($)
        </label>
        <input
          id={`${idPrefix}-price`}
          type="text"
          required
          placeholder="49.99"
          value={values.ticketPrice}
          onChange={(e) => onChange('ticketPrice', e.target.value)}
          className={inputClassName}
        />
      </div>
    </>
  );
}
