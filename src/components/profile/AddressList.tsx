import type { Dictionary } from "@/i18n/dictionaries";
import { removeAddressAction, setDefaultAddressAction } from "@/lib/actions/profile-actions";
import type { SavedAddress } from "@/lib/addresses-repo";

interface AddressListProps {
  addresses: readonly SavedAddress[];
  dict: Dictionary["profile"];
}

export function AddressList({ addresses, dict }: AddressListProps) {
  if (addresses.length === 0) {
    return <p className="text-sm text-muted">{dict.addressesEmpty}</p>;
  }

  return (
    <ul className="space-y-2">
      {addresses.map((item) => (
        <li key={item.id} className="flex flex-col gap-2 rounded-2xl border border-line p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-medium break-words">{item.city}, {item.address}</p>
            {item.isDefault && (
              <span className="mt-1 inline-block rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">{dict.default}</span>
            )}
          </div>
          <div className="flex shrink-0 gap-1 text-sm">
            {!item.isDefault && (
              <form action={setDefaultAddressAction.bind(null, item.id)}>
                <button type="submit" className="tap rounded-full px-3 text-brand hover:underline">{dict.makeDefault}</button>
              </form>
            )}
            <form action={removeAddressAction.bind(null, item.id)}>
              <button type="submit" className="tap rounded-full px-3 text-muted hover:text-accent">{dict.remove}</button>
            </form>
          </div>
        </li>
      ))}
    </ul>
  );
}
