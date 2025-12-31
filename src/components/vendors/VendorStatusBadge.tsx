
'use client';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  calculateVendorStatus,
  statusIcons,
  statusStyles,
  type VendorStatus,
  type VendorWithStatus,
} from '@/lib/VendorStatusUtils';
import type { Vendor } from '@/lib/types';
import { cn } from '@/lib/utils';
import { CheckCircle, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface VendorStatusBadgeProps {
  vendor: Vendor;
}

function IncompletePopoverContent({
  status,
  onComplete,
}: {
  status: VendorWithStatus;
  onComplete: () => void;
}) {
  return (
    <div>
      <h4 className="font-semibold text-foreground">
        Vendor details incomplete
      </h4>
      <p className="mt-2 text-sm text-muted-foreground">
        This vendor is marked as incomplete because the following information is
        missing:
      </p>
      <ul className="mt-3 list-disc list-inside space-y-1 text-sm">
        {status.missingFields.map((field) => (
          <li key={field} className="text-muted-foreground">
            {field}
          </li>
        ))}
      </ul>
      <Button size="sm" className="w-full mt-4" onClick={onComplete}>
        Complete Vendor Details
      </Button>
    </div>
  );
}

function UnregisteredPopoverContent({
  onAddGst,
  onChangeType,
}: {
  onAddGst: () => void;
  onChangeType: () => void;
}) {
  return (
    <div>
      <h4 className="font-semibold text-foreground">
        Vendor not registered under GST
      </h4>
      <p className="mt-2 text-sm text-muted-foreground">
        This vendor is marked as an Individual, so GST registration is not
        mandatory.
      </p>
      <div className="mt-3 rounded-md border bg-muted/50 p-3 text-xs text-muted-foreground">
        <Info className="float-left mr-2 h-4 w-4" />
        You can add GST details later if this vendor becomes registered.
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button size="sm" variant="outline" onClick={onChangeType}>
          Change Business Type
        </Button>
        <Button size="sm" onClick={onAddGst}>
          Add GST (Optional)
        </Button>
      </div>
    </div>
  );
}

export function VendorStatusBadge({ vendor }: VendorStatusBadgeProps) {
  const router = useRouter();
  const status = calculateVendorStatus(vendor);
  const Icon = statusIcons[status.name];

  const navigateToBusinessInfo = () => {
    router.push(`/dashboard/vendors/${vendor.id}?tab=business-info&edit=true`);
  };

  if (status.name === 'Complete') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <div
              className={cn(
                'flex items-center gap-1.5',
                statusStyles[status.name]
              )}
            >
              <Icon className="h-3 w-3" />
              {status.name}
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>All required vendor details are complete.</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Popover>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <button
                className={cn(
                  'flex items-center gap-1.5 cursor-pointer',
                  statusStyles[status.name]
                )}
              >
                <Icon className="h-3 w-3" />
                {status.name}
              </button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>Click to see details and required actions.</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <PopoverContent className="w-80">
        {status.name === 'Incomplete' ? (
          <IncompletePopoverContent
            status={status}
            onComplete={navigateToBusinessInfo}
          />
        ) : status.name === 'Unregistered' ? (
          <UnregisteredPopoverContent
            onAddGst={navigateToBusinessInfo}
            onChangeType={navigateToBusinessInfo}
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

    