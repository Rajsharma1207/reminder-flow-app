
'use client';
import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronsUpDown, UserPlus } from 'lucide-react';
import type { Vendor } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { cn } from '@/lib/utils';

interface VendorSelectorProps {
    vendors: Vendor[];
    selectedVendorId: string;
    onSelectVendor: (vendorId: string) => void;
    loading: boolean;
}

export function VendorSelector({ vendors, selectedVendorId, onSelectVendor, loading }: VendorSelectorProps) {
    const [open, setOpen] = useState(false);
    const [searchValue, setSearchValue] = useState('');
    const router = useRouter();

    const selectedVendor = useMemo(
        () => vendors.find((vendor) => vendor.id === selectedVendorId),
        [vendors, selectedVendorId]
    );

    const handleAddNewVendor = () => {
        const currentPath = '/dashboard/receivables/new';
        router.push(`/dashboard/vendors/new?redirect=${encodeURIComponent(currentPath)}`);
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full justify-between font-normal"
                    disabled={loading}
                >
                    {selectedVendor ? (
                        <div className="flex items-center gap-2">
                             <Avatar className="h-6 w-6">
                                <AvatarImage src={`https://i.pravatar.cc/150?u=${selectedVendor.name}`} alt={selectedVendor.name} />
                                <AvatarFallback>{selectedVendor.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            {selectedVendor.name}
                        </div>
                    ) : 'Select a vendor...'}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </DialogTrigger>
            <DialogContent className="p-0">
                <DialogHeader className="p-4 pb-0">
                    <DialogTitle>Select a Vendor</DialogTitle>
                </DialogHeader>
                <Command
                    value={selectedVendor?.name || ''}
                    onValueChange={setSearchValue}
                    filter={(value, search) => {
                        if (!value) return 0;
                        return value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0;
                    }}
                >
                    <CommandInput placeholder="Search vendors..." />
                    <CommandEmpty>
                        <div className="p-4 text-center text-sm text-muted-foreground">
                            No vendor found.
                             <Button variant="link" onClick={handleAddNewVendor} className="text-sm">
                                <UserPlus className="mr-2 h-4 w-4" />
                                Add a new vendor
                            </Button>
                        </div>
                    </CommandEmpty>
                    <ScrollArea className="h-72">
                        <CommandList>
                            <CommandGroup>
                                {vendors.map((vendor) => (
                                    <CommandItem
                                        key={vendor.id}
                                        value={vendor.name}
                                        onSelect={() => {
                                            onSelectVendor(vendor.id);
                                            setOpen(false);
                                        }}
                                        className={cn("flex items-center gap-3")}
                                    >
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={`https://i.pravatar.cc/150?u=${vendor.name}`} alt={vendor.name} />
                                            <AvatarFallback>{vendor.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div className="flex flex-col">
                                            <span className="font-medium">{vendor.name}</span>
                                            <span className="text-xs text-muted-foreground">{vendor.email}</span>
                                        </div>
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </ScrollArea>
                    <div className="p-2 border-t">
                        <Button variant="ghost" onClick={handleAddNewVendor} className="w-full justify-start text-sm">
                            <UserPlus className="mr-2 h-4 w-4" />
                            Add New Vendor
                        </Button>
                    </div>
                </Command>
            </DialogContent>
        </Dialog>
    );
}
