
import Link from 'next/link';
import { PlusCircle, MoreVertical, Play, Pause, Trash2, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
  } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { automations } from '@/lib/placeholder-data';
import { cn } from '@/lib/utils';
import type { Automation } from '@/lib/types';


const statusStyles: { [key in Automation['status']]: string } = {
    Active: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300 border-green-500/50',
    Paused: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300 border-yellow-500/50',
    Error: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-red-500/50',
};


export default function AutomationsPage() {
  return (
    <div className="flex min-h-screen w-full flex-col">
       <header className="mb-8 flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
            Automations
            </h1>
            <p className="text-muted-foreground">
            Create and manage your automated messaging workflows.
            </p>
        </div>
        <Button asChild>
            <Link href="/dashboard/flows/new"><PlusCircle className="mr-2 h-4 w-4" /> Create Automation</Link>
        </Button>
      </header>
      <main>
        <Card>
            <CardHeader>
                <CardTitle>Your Automations</CardTitle>
                <CardDescription>
                A list of all automations in your account.
                </CardDescription>
            </CardHeader>
            <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Status</TableHead>
                    <TableHead className="hidden md:table-cell">Trigger</TableHead>
                    <TableHead className="hidden lg:table-cell">Vendors</TableHead>
                    <TableHead className="hidden lg:table-cell">Last Run</TableHead>
                    <TableHead className="text-right">Next Run</TableHead>
                    <TableHead>
                        <span className="sr-only">Actions</span>
                    </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {automations.map(flow => (
                        <TableRow key={flow.id}>
                            <TableCell className="font-medium">{flow.name}</TableCell>
                            <TableCell className="hidden md:table-cell">
                                <Badge variant="outline" className={cn("font-semibold", statusStyles[flow.status])}>
                                    {flow.status === 'Error' && <AlertCircle className="mr-1 h-3 w-3" />}
                                    {flow.status}
                                </Badge>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">{flow.trigger}</TableCell>
                            <TableCell className="hidden lg:table-cell">{flow.vendorsCount}</TableCell>
                            <TableCell className="hidden lg:table-cell">{flow.lastRun}</TableCell>
                            <TableCell className="text-right">{flow.nextRun}</TableCell>
                            <TableCell className="text-right">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                    <Button aria-haspopup="true" size="icon" variant="ghost">
                                        <MoreVertical className="h-4 w-4" />
                                        <span className="sr-only">Toggle menu</span>
                                    </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                    {flow.status === 'Active' ? (
                                        <DropdownMenuItem><Pause className="mr-2 h-4 w-4" /> Pause</DropdownMenuItem>
                                    ) : (
                                        <DropdownMenuItem><Play className="mr-2 h-4 w-4" /> Resume</DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}
