import Link from 'next/link';
import { PlusCircle, MoreVertical, Play, Pause, Trash2 } from 'lucide-react';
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
import { reminderFlows } from '@/lib/placeholder-data';
import { cn } from '@/lib/utils';


export default function FlowsPage() {
  return (
    <div className="flex min-h-screen w-full flex-col">
       <header className="mb-8 flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
            Reminder Flows
            </h1>
            <p className="text-muted-foreground">
            Automate your communication with powerful, multi-step flows.
            </p>
        </div>
        <Button asChild>
            <Link href="/dashboard/flows/new"><PlusCircle className="mr-2 h-4 w-4" /> Create Flow</Link>
        </Button>
      </header>
      <main>
        <Card>
            <CardHeader>
                <CardTitle>Your Flows</CardTitle>
                <CardDescription>
                A list of all reminder flows in your account.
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
                    {reminderFlows.map(flow => (
                        <TableRow key={flow.id}>
                            <TableCell className="font-medium">{flow.name}</TableCell>
                            <TableCell className="hidden md:table-cell">
                                <Badge variant={flow.isActive ? "default" : "secondary"} className={cn(flow.isActive ? 'bg-green-600' : 'bg-muted-foreground')}>
                                    {flow.isActive ? 'Active' : 'Paused'}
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
                                    {flow.isActive ? (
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
