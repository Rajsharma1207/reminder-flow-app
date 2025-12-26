
'use client';
import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { PlusCircle, Search, Upload, MoreVertical, Send, AlarmClock, Edit, Trash2, MessageCircle, Mail, Clock, Languages, Repeat, CheckCircle, XCircle, Users, Workflow } from 'lucide-react';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu"
import type { Vendor, Automation } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
  } from "@/components/ui/tooltip"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AddVendorForm } from '@/components/vendors/AddVendorForm';
import { useVendor } from '@/contexts/VendorContext';
import { useCollection, useUser, useFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';

const statusStyles: { [key: string]: string } = {
    Pending: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    Paid: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Overdue: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
};

const channelIcons = {
    'WhatsApp': MessageCircle,
    'SMS': MessageCircle,
    'Email': Mail,
}

function VendorCard({ vendor, automationCount, onDelete }: { vendor: Vendor, automationCount: number, onDelete: (vendorId: string, vendorName: string) => void }) {
  const ChannelIcon = channelIcons[vendor.preferredChannel];

  const handleLinkClick = () => {
    sessionStorage.setItem('currentVendor', JSON.stringify(vendor));
  }
  
  const handleDropdownClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  }

  return (
    <Card className="shadow-sm hover:shadow-lg transition-shadow duration-300 flex flex-col">
      <Link href={`/dashboard/vendors/${vendor.id}`} onClick={handleLinkClick} className="flex flex-col h-full">
      <CardHeader>
        <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
                <Avatar className="h-12 w-12 border-2 border-background shadow">
                    <AvatarImage src={vendor.avatarUrl} alt={vendor.name} />
                    <AvatarFallback>{vendor.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                    <CardTitle className="font-headline text-lg">{vendor.name}</CardTitle>
                    <CardDescription>{vendor.phone}</CardDescription>
                </div>
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={handleDropdownClick}>
                        <MoreVertical className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" onClick={handleDropdownClick}>
                    <DropdownMenuItem><Send className="mr-2 h-4 w-4" /> Send Message</DropdownMenuItem>
                    <DropdownMenuItem><AlarmClock className="mr-2 h-4 w-4" /> Snooze Reminder</DropdownMenuItem>
                    <DropdownMenuItem><Edit className="mr-2 h-4 w-4" /> Edit Vendor</DropdownMenuItem>
                    <DropdownMenuSeparator />
                     <DropdownMenuItem 
                        className="text-destructive focus:text-destructive focus:bg-destructive/10"
                        onClick={() => onDelete(vendor.id, vendor.name)}
                     >
                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
         <div className="flex justify-between items-center text-sm">
            <Badge variant="outline" className={cn("font-normal", statusStyles[vendor.status])}>
                {vendor.status}
            </Badge>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <div className={cn("flex items-center gap-1", vendor.consent === 'Granted' ? 'text-green-600' : 'text-red-600')}>
                           {vendor.consent === 'Granted' ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                           <span className="text-xs font-medium">{vendor.consent}</span>
                        </div>
                    </TooltipTrigger>
                    <TooltipContent>Communication Consent</TooltipContent>
                </Tooltip>
            </TooltipProvider>
         </div>
          <div className="border-t border-border pt-4">
             <TooltipProvider>
                <div className="flex justify-around text-muted-foreground">
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center gap-2 cursor-default">
                                <Workflow className="h-4 w-4" />
                                <span className="text-xs font-medium">{automationCount}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>Active Automations</TooltipContent>
                    </Tooltip>
                     <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center gap-2 cursor-default">
                                <ChannelIcon className="h-4 w-4 text-primary" />
                                <span className="text-xs font-medium">{vendor.preferredChannel}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>Preferred Channel</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center gap-2 cursor-default">
                                <Clock className="h-4 w-4" />
                                <span className="text-xs">{vendor.workingHours}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>Working Hours ({vendor.timezone})</TooltipContent>
                    </Tooltip>
                     <Tooltip>
                        <TooltipTrigger asChild>
                            <div className="flex items-center gap-2 cursor-default">
                                <Languages className="h-4 w-4" />
                                <span className="text-xs uppercase">{vendor.language}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>Language</TooltipContent>
                    </Tooltip>
                     <Tooltip>
                        <TooltipTrigger asChild>
                           <div className="flex items-center gap-2 cursor-default">
                                <Repeat className="h-4 w-4" />
                                <span className="text-xs">{vendor.paymentCycle}</span>
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>Payment Cycle</TooltipContent>
                    </Tooltip>
                </div>
            </TooltipProvider>
         </div>
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">Last contacted: {vendor.lastContacted}</p>
      </CardFooter>
      </Link>
    </Card>
  );
}


export default function VendorsPage() {
  const { vendors, addVendor, deleteVendor, loading: vendorsLoading } = useVendor();
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { data: automations, loading: automationsLoading } = useCollection<Automation>(firestore, `users/${user?.uid}/automations`, user?.uid);
  const { toast } = useToast();
  
  const [isAddVendorOpen, setIsAddVendorOpen] = useState(false);
  const [vendorToDelete, setVendorToDelete] = useState<{id: string, name: string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'text/csv') {
      toast({
        title: 'Invalid File Type',
        description: 'Please upload a valid CSV file.',
        variant: 'destructive',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const text = e.target?.result as string;
      const lines = text.split(/\r\n|\n/);
      const headers = lines[0].split(',').map(h => h.trim());
      
      // Basic header validation
      const requiredHeaders = ['name', 'email', 'phone'];
      if (!requiredHeaders.every(h => headers.includes(h))) {
        toast({
            title: 'Invalid CSV Headers',
            description: `CSV must include the following headers: ${requiredHeaders.join(', ')}`,
            variant: 'destructive',
        });
        return;
      }
      
      let importedCount = 0;
      for (let i = 1; i < lines.length; i++) {
        const data = lines[i].split(',');
        if (data.length === headers.length) {
            const vendorData = headers.reduce((obj, header, index) => {
                obj[header] = data[index].trim();
                return obj;
            }, {} as any);

            // Basic validation
            if (vendorData.name && vendorData.email && vendorData.phone) {
                 if (!vendors.some(v => v.phone === vendorData.phone)) {
                    await addVendor(vendorData);
                    importedCount++;
                 }
            }
        }
      }
      toast({
          title: 'Import Complete',
          description: `${importedCount} new vendors were successfully imported.`,
      });
    };
    reader.readAsText(file);
    // Reset file input
    event.target.value = '';
  };

  const handleDeleteRequest = (vendorId: string, vendorName: string) => {
    setVendorToDelete({ id: vendorId, name: vendorName });
  };

  const executeDelete = async () => {
    if (!vendorToDelete) return;

    try {
        await deleteVendor(vendorToDelete.id);
        toast({
            title: "Vendor Deleted",
            description: `"${vendorToDelete.name}" has been permanently removed.`,
        });
    } catch (error) {
        console.error("Failed to delete vendor:", error);
        toast({
            title: 'Deletion Failed',
            description: 'Could not delete the vendor. Please try again.',
            variant: 'destructive',
        });
    } finally {
        setVendorToDelete(null);
    }
  }

  const getAutomationCountForVendor = (vendorId: string) => {
    return automations.filter(auto => auto.vendors?.includes(vendorId)).length;
  }

  const isLoading = vendorsLoading || automationsLoading;

  return (
    <>
    <div className="flex min-h-screen w-full flex-col">
       <header className="mb-8 flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
            Vendors
            </h1>
            <p className="text-muted-foreground">
            Manage your vendors and their contact information.
            </p>
        </div>
        <div className="flex items-center gap-2">
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".csv"
                onChange={handleFileChange}
            />
            <Button variant="outline" onClick={handleImportClick}><Upload className="mr-2 h-4 w-4" /> Import CSV</Button>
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
        </div>
      </header>
      <div className="mb-6">
        <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search vendors..." className="pl-9" />
        </div>
      </div>
      <main>
        {isLoading && <p>Loading vendors...</p>}
        {!isLoading && vendors.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {vendors.map(vendor => (
              <VendorCard 
                vendor={vendor} 
                key={vendor.id} 
                automationCount={getAutomationCountForVendor(vendor.id)}
                onDelete={handleDeleteRequest}
              />
            ))}
          </div>
        ) : (
          !isLoading && (
          <Card className="flex flex-col items-center justify-center py-20">
            <CardContent className="text-center text-muted-foreground">
              <Users className="mx-auto h-12 w-12 mb-4" />
              <h3 className="text-lg font-semibold text-foreground">No Vendors Found</h3>
              <p>Get started by adding your first vendor.</p>
              <Dialog open={isAddVendorOpen} onOpenChange={setIsAddVendorOpen}>
                <DialogTrigger asChild>
                  <Button className="mt-4"><PlusCircle className="mr-2 h-4 w-4" /> Add Vendor</Button>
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
            </CardContent>
          </Card>
          )
        )}
      </main>
    </div>
    
    <AlertDialog open={!!vendorToDelete} onOpenChange={(open) => !open && setVendorToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the vendor <span className="font-semibold text-foreground">{vendorToDelete?.name}</span> and all associated data from our servers.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={executeDelete} className="bg-destructive hover:bg-destructive/90">
                Delete Vendor
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>

    </>
  );
}
