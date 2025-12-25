
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { PlusCircle, Search, Upload, MoreVertical, Send, AlarmClock, Edit, MessageCircle, Mail, Clock, Languages, Repeat, CheckCircle, XCircle, Users } from 'lucide-react';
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
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu"
import { vendors as initialVendors } from '@/lib/placeholder-data';
import type { Vendor } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
  } from "@/components/ui/tooltip"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AddVendorForm } from '@/components/vendors/AddVendorForm';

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

function VendorCard({ vendor }: { vendor: Vendor }) {
  const ChannelIcon = channelIcons[vendor.preferredChannel];

  const handleLinkClick = () => {
    sessionStorage.setItem('currentVendor', JSON.stringify(vendor));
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
                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={(e) => {e.preventDefault(); e.stopPropagation();}}>
                        <MoreVertical className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={(e) => {e.preventDefault(); e.stopPropagation();}}><Send className="mr-2 h-4 w-4" /> Send Message</DropdownMenuItem>
                    <DropdownMenuItem onClick={(e) => {e.preventDefault(); e.stopPropagation();}}><AlarmClock className="mr-2 h-4 w-4" /> Snooze Reminder</DropdownMenuItem>
                    <DropdownMenuItem onClick={(e) => {e.preventDefault(); e.stopPropagation();}}><Edit className="mr-2 h-4 w-4" /> Edit Vendor</DropdownMenuItem>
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
  const [vendors, setVendors] = useState<Vendor[]>(initialVendors);
  const [isAddVendorOpen, setIsAddVendorOpen] = useState(false);
  
  const handleVendorAdded = (newVendor: Omit<Vendor, 'id'>) => {
    const vendorWithId: Vendor = {
        ...newVendor,
        id: `vendor-${Date.now()}`,
        avatarUrl: `https://i.pravatar.cc/150?u=${Date.now()}`,
        lastContacted: 'Never',
        consent: 'Granted',
        timezone: 'UTC',
        status: 'Pending',
        responseTimes: [],
        preferredChannel: 'Email',
        workingHours: '09:00-17:00',
        language: 'en',
        paymentCycle: 'Monthly'
    };
    setVendors(prevVendors => [vendorWithId, ...prevVendors]);
    setIsAddVendorOpen(false);
  };

  return (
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
            <Button variant="outline"><Upload className="mr-2 h-4 w-4" /> Import CSV</Button>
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
                <AddVendorForm onVendorAdded={handleVendorAdded} />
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
        {vendors.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {vendors.map(vendor => (
              <VendorCard vendor={vendor} key={vendor.id} />
            ))}
          </div>
        ) : (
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
                  <AddVendorForm onVendorAdded={handleVendorAdded} />
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
