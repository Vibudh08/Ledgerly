import { SkeletonBlock, SkeletonTableFrame } from './SkeletonBlock'

export function VendorTableSkeleton() {
  return (
    <SkeletonTableFrame headers={['Vendor', 'Contact', 'GSTIN', 'Registration', 'Address', 'Actions']} label="Loading vendor records">
      {Array.from({ length: 5 }, (_, index) => (
        <tr key={index}>
          <td className="px-4 py-4 sm:px-5"><SkeletonBlock className="h-3.5 w-28" /><SkeletonBlock className="mt-2 h-2.5 w-36" /></td>
          <td className="px-4 py-4 sm:px-5"><SkeletonBlock className="h-3 w-24" /></td>
          <td className="px-4 py-4 sm:px-5"><SkeletonBlock className="h-3 w-20" /></td>
          <td className="px-4 py-4 sm:px-5"><SkeletonBlock className="h-6 w-20 rounded-full" /></td>
          <td className="px-4 py-4 sm:px-5"><SkeletonBlock className="h-3 w-40" /></td>
          <td className="px-4 py-4 sm:px-5"><div className="flex justify-end gap-2"><SkeletonBlock className="size-8 rounded-lg" /><SkeletonBlock className="size-8 rounded-lg" /><SkeletonBlock className="size-8 rounded-lg" /></div></td>
        </tr>
      ))}
    </SkeletonTableFrame>
  )
}
