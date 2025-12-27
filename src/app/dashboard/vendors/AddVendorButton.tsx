'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AddVendorForm } from '@/components/vendors/AddVendorForm';
import { PlusCircle } from 'lucide-react';


export function AddVendorButton() {
    const [isAddVendorOpen, setIsAddVendorOpen] = useState(false);

    return (
        <Dialog open={isAddVendorOpen} onOpenChange={setIsAddVendorOpen}>
            <DialogTrigger asChild>
            <Button><PlusCircle className="mr-2 h-4 w-4" /> Add Vendor</Button>
            </DialogTrigger>
            <DialogContent>
            <DialogHeader>
                <DialogTitle>Add New Vendor</DialogTitle>
                <DialogDescription>
                Fill in the details below to add a new vendor to your list.
                </DialogDescription>
            </DialogHeader>
            <AddVendorForm onVendorAdded={() => setIsAddVendorOpen(false)} />
            </DialogContent>
        </Dialog>
    )
}
