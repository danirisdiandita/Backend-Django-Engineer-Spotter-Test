import { useEffect, useState } from 'react'
import { Console } from '@/Console'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TooltipProvider } from '@/components/ui/tooltip'
import { endpoints } from '@/endpoints'
import { Planner } from '@/Planner'
import { call } from '@/request'

const health = endpoints.find((e) => e.id === 'health')!

export default function App() {
  const [apiUp, setApiUp] = useState<boolean | null>(null)

  useEffect(() => {
    const check = () => call(health).then((r) => setApiUp(r.kind === 'ok'))
    check()
    const id = setInterval(check, 5000)
    return () => clearInterval(id)
  }, [])

  return (
    <TooltipProvider>
      <Tabs defaultValue="planner" className="min-h-svh gap-0 bg-muted/40">
        <header className="flex items-center gap-6 border-b bg-background px-6 py-3">
          <h1 className="font-heading text-lg font-semibold">Spotter fuel route demo</h1>
          <TabsList>
            <TabsTrigger value="planner">Route planner</TabsTrigger>
            <TabsTrigger value="console">API console</TabsTrigger>
          </TabsList>
          <Badge
            className="ml-auto"
            variant={apiUp === null ? 'secondary' : apiUp ? 'success' : 'destructive'}
          >
            API {apiUp === null ? 'checking' : apiUp ? 'online' : 'offline'}
          </Badge>
        </header>
        <TabsContent value="planner">
          <Planner />
        </TabsContent>
        <TabsContent value="console">
          <Console />
        </TabsContent>
      </Tabs>
    </TooltipProvider>
  )
}
