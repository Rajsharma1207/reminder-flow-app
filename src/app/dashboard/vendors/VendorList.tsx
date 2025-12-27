
'use client';
import React, { useState, useRef, useMemo } from 'react';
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
  } from '@/components/ui/alert-dialog';
import { useVendor } from '@/contexts/VendorContext';
import { useToast } from '@/hooks/use-toast';
import { AddVendorButton } from './AddVendorButton';
import { useUser, useFirebase, useCollection } from '@/firebase';
import { collection, query } from 'firebase/firestore';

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

export function VendorPageSkeleton() {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="shadow-sm">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-muted/50 animate-pulse"></div>
                  <div>
                    <div className="h-5 w-24 rounded bg-muted/50 animate-pulse mb-2"></div>
                    <div className="h-4 w-20 rounded bg-muted/50 animate-pulse"></div>
                  </div>
                </div>
                <div className="h-8 w-8 rounded bg-muted/50 animate-pulse"></div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="h-5 w-16 rounded-full bg-muted/50 animate-pulse"></div>
                <div className="h-5 w-16 rounded-full bg-muted/50 animate-pulse"></div>
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-around">
                  {[...Array(5)].map((_, j) => (
                    <div key={j} className="h-5 w-5 rounded bg-muted/50 animate-pulse"></div>
                  ))}
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <div className="h-4 w-32 rounded bg-muted/50 animate-pulse"></div>
            </CardFooter>
          </Card>
        ))}
      </div>
    );
  }

function VendorCard({ vendor, automationCount, onDelete }: { vendor: Vendor, automationCount: number, onDelete: (vendorId: string, vendorName: string) => void }) {
  const ChannelIcon = vendor.preferredChannel ? channelIcons[vendor.preferredChannel] : MessageCircle;

  const handleLinkClick = () => {
    // No-op, navigation is handled by Link component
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
                    <AvatarImage src={`https://i.pravatar.cc/150?u=${vendor.name}`} alt={vendor.name} />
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
            <Badge variant="outline" className={cn("font-normal", vendor.status && statusStyles[vendor.status])}>
                {vendor.status || 'Pending'}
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


export default function VendorList() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { vendors, deleteVendor, loading: vendorContextLoading } = useVendor();

  const automationsQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'automations'));
  }, [firestore, user]);
  const { data: automations, loading: automationsLoading } = useCollection<Automation>(automationsQuery);

  const { toast } = useToast();
  
  const [vendorToDelete, setVendorToDelete] = useState<{id: string, name: string} | null>(null);

  const isLoading = vendorContextLoading || automationsLoading;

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
    if (!automations) return 0;
    // The 'vendors' property on an automation might not exist, so we need to check for it.
    return automations.filter(auto => auto.vendors?.includes(vendorId)).length;
  }
  
  if (isLoading) {
    return <VendorPageSkeleton />;
  }

  return (
    <>
    {vendors && vendors.length > 0 ? (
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
        <Card className="flex flex-col items-center justify-center py-20">
        <CardContent className="text-center text-muted-foreground">
            <Users className="mx-auto h-12 w-12 mb-4" />
            <h3 className="text-lg font-semibold text-foreground">No Vendors Found</h3>
            <p>Get started by adding your first vendor.</p>
            <div className="mt-4">
              <AddVendorButton />
            </div>
        </CardContent>
        </Card>
    )}
    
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
