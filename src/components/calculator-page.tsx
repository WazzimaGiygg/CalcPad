"use client";

import { AlertCircle, FileJson, FileText, Save, Sheet, Trash2, Upload, Eraser, ChevronsLeft, ChevronsRight, HelpCircle } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "./ui/scroll-area";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "./ui/tooltip";

type SavedResult = {
  id: number;
  expression: string;
  result: number;
  comment: string;
  type: string;
  timestamp: string;
  displayDate: string;
};

export function CalculatorPage() {
  const [display, setDisplay] = useState('0');
  const [memory, setMemory] = useState(0);
  const [savedResults, setSavedResults] = useState<SavedResult[]>([]);
  const [isAdvancedMode, setAdvancedMode] = useState(false);
  const [comment, setComment] = useState('');
  const [resultType, setResultType] = useState('calculation');
  const [currentResult, setCurrentResult] = useState<number | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const resultsFromStorage = JSON.parse(localStorage.getItem('calculatorResults') || '[]');
      const memoryFromStorage = parseFloat(localStorage.getItem('calculatorMemory') || '0');
      setSavedResults(resultsFromStorage);
      setMemory(memoryFromStorage);
    } catch (error) {
      console.error("Failed to load data from localStorage", error);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('calculatorResults', JSON.stringify(savedResults));
  }, [savedResults]);

  useEffect(() => {
    localStorage.setItem('calculatorMemory', memory.toString());
  }, [memory]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key;
      if (key >= '0' && key <= '9') appendToDisplay(key);
      else if (['+', '-', '*', '/'].includes(key)) appendToDisplay(key);
      else if (key === '.' || key === ',') appendToDisplay('.');
      else if (key === '(' || key === ')') appendToDisplay(key);
      else if (key === 'Enter' || key === '=') {
        event.preventDefault();
        calculate();
      }
      else if (key === 'Backspace') backspace();
      else if (key === 'Escape') clearDisplay();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [display]);


  const appendToDisplay = (value: string) => {
    if (display === '0' && value !== '.') {
      setDisplay(value);
    } else {
      setDisplay(display + value);
    }
  };
  
  const appendFunction = (func: string) => {
    if (display === '0' || display === "Erro") {
        setDisplay(func);
    } else {
        const lastChar = display.slice(-1);
        if (lastChar.match(/[\d\)]/)) {
            setDisplay(display + '*' + func);
        } else {
            setDisplay(display + func);
        }
    }
  };

  const clearDisplay = () => setDisplay('0');

  const backspace = () => setDisplay(display.length > 1 ? display.slice(0, -1) : '0');

  const factorial = (n: number): number => {
    if (n < 0) return NaN;
    if (n === 0) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
      result *= i;
    }
    return result;
  };

  const calculate = () => {
    try {
      let expression = display
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/π/g, 'Math.PI')
        .replace(/e/g, 'Math.E')
        .replace(/\^/g, '**');

      expression = expression.replace(/(\d+)!/g, (_, n) => factorial(parseInt(n)).toString());
      
      if(expression.includes('%')){
        // Super simple percentage logic, can be improved. E.g., 10+10% = 11
        const parts = expression.split(/([+\-*/])/);
        if(parts.length > 1){
            const lastPart = parts[parts.length-1];
            if(lastPart.includes('%')){
                const percentVal = parseFloat(lastPart.replace('%','')) / 100;
                const baseVal = new Function('return ' + parts.slice(0,-2).join(''))();
                parts[parts.length-1] = (baseVal * percentVal).toString();
                expression = parts.join('');
            }
        } else {
            expression = expression.replace(/([\d.]+)%/g, (_, n) => (parseFloat(n) / 100).toString());
        }
      }

      // Basic sanitization
      const safeExpression = expression.replace(/[^-()\d/*+%.eMathPIsqrtpowasincostanlogabsrnd]/g, '');

      const result = new Function('return ' + safeExpression)();
      
      if (isNaN(result) || !isFinite(result)) {
        throw new Error("Invalid calculation");
      }
      
      setCurrentResult(result);
      setDisplay(String(Number(result.toPrecision(15))));

    } catch (error) {
      console.error(error);
      setDisplay('Erro');
      setCurrentResult(null);
      toast({
        variant: "destructive",
        title: "Calculation Error",
        description: "The expression could not be evaluated.",
      });
    }
  };
  
  const memoryClear = () => setMemory(0);
  const memoryRecall = () => appendToDisplay(String(memory));
  const memoryAdd = () => {
      try {
        const val = new Function('return ' + display)();
        setMemory(prev => prev + val);
      } catch (e) {
          toast({ variant: "destructive", title: "Memory Error" });
      }
  }
  const memorySubtract = () => {
      try {
        const val = new Function('return ' + display)();
        setMemory(prev => prev - val);
      } catch (e) {
          toast({ variant: "destructive", title: "Memory Error" });
      }
  }

  const saveResult = () => {
    if (display === '0' || display === 'Erro' || currentResult === null) {
      toast({ variant: 'destructive', title: 'Cannot Save', description: 'Please perform a valid calculation first.' });
      return;
    }
    const newResult: SavedResult = {
      id: Date.now(),
      expression: display,
      result: currentResult,
      comment: comment || 'N/A',
      type: resultType,
      timestamp: new Date().toISOString(),
      displayDate: new Date().toLocaleString('pt-BR'),
    };
    setSavedResults([newResult, ...savedResults]);
    setComment('');
    toast({ title: 'Success', description: 'Result saved successfully.' });
  };
  
  const deleteResult = (id: number) => {
    setSavedResults(savedResults.filter(r => r.id !== id));
    toast({ title: 'Deleted', description: 'Result removed from history.' });
  };

  const clearAllResults = () => {
    if (window.confirm('Are you sure you want to delete all saved results?')) {
      setSavedResults([]);
      toast({ title: 'History Cleared', description: 'All saved results have been deleted.' });
    }
  };
  
  const downloadFile = (filename: string, content: string, type: string) => {
      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };
  
  const exportToJSON = () => {
      if (!savedResults.length) return toast({variant: 'destructive', title: 'Export Failed', description: 'No results to export.'});
      const data = JSON.stringify({
          exportedAt: new Date().toISOString(),
          results: savedResults
      }, null, 2);
      downloadFile('calc_results.json', data, 'application/json');
  };

  const exportToCSV = () => {
      if (!savedResults.length) return toast({variant: 'destructive', title: 'Export Failed', description: 'No results to export.'});
      const header = "ID,Expression,Result,Comment,Type,Date\n";
      const rows = savedResults.map(r => `${r.id},"${r.expression.replace(/"/g, '""')}",${r.result},"${r.comment.replace(/"/g, '""')}",${r.type},"${r.displayDate}"`).join('\n');
      downloadFile('calc_results.csv', header + rows, 'text/csv;charset=utf-8;');
  };

  const exportToTXT = () => {
      if (!savedResults.length) return toast({variant: 'destructive', title: 'Export Failed', description: 'No results to export.'});
      const text = savedResults.map(r => `Expression: ${r.expression}\nResult: ${r.result}\nComment: ${r.comment}\nType: ${r.type}\nDate: ${r.displayDate}\n\n${'-'.repeat(20)}\n`).join('');
      downloadFile('calc_results.txt', text, 'text/plain;charset=utf-8;');
  };

  const importFromJSON = () => fileInputRef.current?.click();

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.results && Array.isArray(data.results)) {
          setSavedResults(prev => [...data.results, ...prev].slice(0, 50));
          toast({ title: 'Import Successful', description: `${data.results.length} results imported.` });
        } else {
          throw new Error('Invalid JSON format.');
        }
      } catch (error) {
        toast({ variant: 'destructive', title: 'Import Failed', description: 'Invalid file or format.' });
      }
    };
    reader.readAsText(file);
    if(fileInputRef.current) fileInputRef.current.value = '';
  };
  
  const renderButtons = (buttons: any[]) => (
      buttons.map((btn, i) =>
        btn.tooltip ? (
          <Tooltip key={i}>
            <TooltipTrigger asChild>
              <Button {...btn} aria-label={btn.tooltip}>{btn.label}</Button>
            </TooltipTrigger>
            <TooltipContent><p>{btn.tooltip}</p></TooltipContent>
          </Tooltip>
        ) : <Button key={i} {...btn} aria-label={btn.label}>{btn.label}</Button>
      )
  );

  const basicButtons = [
    { label: 'C', onClick: clearDisplay, className: 'bg-red-600 hover:bg-red-500 text-white', tooltip: 'Clear display (Esc)' },
    { label: '⌫', onClick: backspace, className: 'bg-slate-600 hover:bg-slate-500 text-white', tooltip: 'Backspace' },
    { label: '(', onClick: () => appendToDisplay('('), className: 'bg-slate-600 hover:bg-slate-500 text-white' },
    { label: ')', onClick: () => appendToDisplay(')'), className: 'bg-slate-600 hover:bg-slate-500 text-white' },
    { label: '÷', onClick: () => appendToDisplay('/'), className: 'bg-primary' },
    { label: '7', onClick: () => appendToDisplay('7'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '8', onClick: () => appendToDisplay('8'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '9', onClick: () => appendToDisplay('9'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '×', onClick: () => appendToDisplay('*'), className: 'bg-primary' },
    { label: '4', onClick: () => appendToDisplay('4'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '5', onClick: () => appendToDisplay('5'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '6', onClick: () => appendToDisplay('6'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '-', onClick: () => appendToDisplay('-'), className: 'bg-primary' },
    { label: '1', onClick: () => appendToDisplay('1'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '2', onClick: () => appendToDisplay('2'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '3', onClick: () => appendToDisplay('3'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '+', onClick: () => appendToDisplay('+'), className: 'bg-primary' },
    { label: '0', onClick: () => appendToDisplay('0'), className: 'col-span-2 bg-secondary hover:bg-secondary/80' },
    { label: '.', onClick: () => appendToDisplay('.'), className: 'bg-secondary hover:bg-secondary/80' },
    { label: '=', onClick: calculate, className: 'bg-emerald-600 hover:bg-emerald-500 text-white', tooltip: 'Calculate (=)' },
  ];

  const advancedButtons = [
    { label: 'sin', onClick: () => appendFunction('Math.sin('), className: 'bg-accent'},
    { label: 'cos', onClick: () => appendFunction('Math.cos('), className: 'bg-accent'},
    { label: 'tan', onClick: () => appendFunction('Math.tan('), className: 'bg-accent'},
    { label: 'asin', onClick: () => appendFunction('Math.asin('), className: 'bg-accent'},
    { label: 'acos', onClick: () => appendFunction('Math.acos('), className: 'bg-accent'},
    { label: 'atan', onClick: () => appendFunction('Math.atan('), className: 'bg-accent'},
    { label: '√', onClick: () => appendFunction('Math.sqrt('), className: 'bg-accent'},
    { label: 'xʸ', onClick: () => appendToDisplay('**'), className: 'bg-accent', tooltip: 'Power' },
    { label: 'log', onClick: () => appendFunction('Math.log10('), className: 'bg-accent' },
    { label: 'ln', onClick: () => appendFunction('Math.log('), className: 'bg-accent' },
    { label: 'π', onClick: () => appendToDisplay('Math.PI'), className: 'bg-accent'},
    { label: 'e', onClick: () => appendToDisplay('Math.E'), className: 'bg-accent'},
    { label: 'n!', onClick: () => appendToDisplay('!'), className: 'bg-accent'},
    { label: '|x|', onClick: () => appendFunction('Math.abs('), className: 'bg-accent'},
    { label: '%', onClick: () => appendToDisplay('%'), className: 'bg-accent'},
    { label: 'rnd', onClick: () => appendFunction('Math.random()'), className: 'bg-accent'},
  ];

  const memoryButtons = [
    { label: 'MC', onClick: memoryClear, className: 'bg-amber-500 hover:bg-amber-400 text-white', tooltip: 'Memory Clear' },
    { label: 'MR', onClick: memoryRecall, className: 'bg-amber-500 hover:bg-amber-400 text-white', tooltip: 'Memory Recall' },
    { label: 'M+', onClick: memoryAdd, className: 'bg-amber-500 hover:bg-amber-400 text-white', tooltip: 'Memory Add' },
    { label: 'M-', onClick: memorySubtract, className: 'bg-amber-500 hover:bg-amber-400 text-white', tooltip: 'Memory Subtract' },
  ];

  return (
    <TooltipProvider>
    <div className="min-h-screen">
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <header className="text-center mb-8 pb-6 border-b border-white/10">
          <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
            CalcPad
          </h1>
          <p className="text-lg text-muted-foreground">Advanced Scientific Calculator with Result Logging</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>Calculator</CardTitle>
                    <div className="flex items-center gap-2">
                        <Button variant={!isAdvancedMode ? 'default' : 'outline'} size="sm" onClick={() => setAdvancedMode(false)}>Basic</Button>
                        <Button variant={isAdvancedMode ? 'default' : 'outline'} size="sm" onClick={() => setAdvancedMode(true)}>Advanced</Button>
                    </div>
                  </div>
              </CardHeader>
              <CardContent>
                <div className="bg-background rounded-lg p-4 text-right text-4xl font-code h-24 overflow-x-auto overflow-y-hidden border-2 border-primary mb-4 break-all">
                  {display}
                </div>
                <div className="grid grid-cols-5 gap-2 mb-2 text-xs">
                    {renderButtons(basicButtons)}
                </div>
                {isAdvancedMode && (
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 mb-2 text-xs">
                        {renderButtons(advancedButtons)}
                    </div>
                )}
                 <div className="grid grid-cols-4 gap-2 mb-2">
                    {renderButtons(memoryButtons)}
                </div>
                <div className="flex justify-between items-center bg-muted p-2 rounded-md mt-4">
                    <span className="text-sm font-medium text-muted-foreground">Memory:</span>
                    <span className="text-sm font-code text-amber-400 font-bold">{memory}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Result History</CardTitle>
                <CardDescription>Save, manage, and export your calculations.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 mb-6">
                    <div className="space-y-2">
                        <Label htmlFor="result-type">Result Type</Label>
                        <Select value={resultType} onValueChange={setResultType}>
                            <SelectTrigger id="result-type"><SelectValue/></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="calculation">Calculation</SelectItem>
                                <SelectItem value="scientific">Scientific</SelectItem>
                                <SelectItem value="financial">Financial</SelectItem>
                                <SelectItem value="statistical">Statistical</SelectItem>
                                <SelectItem value="engineering">Engineering</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="comment">Comment</Label>
                        <Textarea id="comment" placeholder="Optional: add a note about this calculation..." value={comment} onChange={e => setComment(e.target.value)} />
                    </div>
                    <Button onClick={saveResult} className="w-full bg-emerald-600 hover:bg-emerald-500"><Save className="mr-2 h-4 w-4"/> Save Current Result</Button>
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold">Saved Results</h3>
                        {savedResults.length > 0 && <Button variant="destructive" size="sm" onClick={clearAllResults}><Eraser className="mr-2 h-4 w-4"/>Clear All</Button>}
                    </div>
                    <ScrollArea className="h-64 rounded-md border p-4">
                        {savedResults.length === 0 ? (
                            <p className="text-sm text-center text-muted-foreground pt-10">No results saved yet.</p>
                        ) : (
                            savedResults.map(r => (
                                <div key={r.id} className="mb-4 p-3 rounded-md bg-muted/50 border-l-4 border-primary">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-code text-sm break-all">{r.expression} = <span className="font-bold">{r.result}</span></p>
                                            <p className="text-xs text-muted-foreground italic mt-1">{r.comment} [<span className="text-primary">{r.type}</span>]</p>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteResult(r.id)}><Trash2 className="h-4 w-4 text-red-500"/></Button>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2 text-right">{r.displayDate}</p>
                                </div>
                            ))
                        )}
                    </ScrollArea>
                </div>
              </CardContent>
              <CardFooter className="flex-col items-stretch space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                      <Button onClick={exportToJSON} variant="outline"><FileJson className="mr-2 h-4 w-4"/>JSON</Button>
                      <Button onClick={exportToCSV} variant="outline"><Sheet className="mr-2 h-4 w-4"/>CSV</Button>
                      <Button onClick={exportToTXT} variant="outline"><FileText className="mr-2 h-4 w-4"/>TXT</Button>
                  </div>
                  <Button onClick={importFromJSON} className="w-full bg-amber-500 hover:bg-amber-400"><Upload className="mr-2 h-4 w-4"/>Import JSON</Button>
                  <input type="file" ref={fileInputRef} onChange={handleFileImport} accept=".json" className="hidden" />
              </CardFooter>
            </Card>
          </div>
        </div>

        <Card className="mt-8">
            <CardHeader>
                <CardTitle className="flex items-center"><HelpCircle className="mr-2"/> Instructions</CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
                <div className="space-y-2">
                    <h4 className="font-semibold text-primary">Basic Functions</h4>
                    <ul className="list-disc list-inside text-muted-foreground space-y-1">
                        <li><span className="font-bold">C</span>: Clears the display</li>
                        <li><span className="font-bold">⌫</span>: Deletes the last character</li>
                        <li><span className="font-bold">%</span>: Calculates percentage</li>
                        <li><span className="font-bold">Enter</span>: Calculates the result</li>
                    </ul>
                </div>
                <div className="space-y-2">
                    <h4 className="font-semibold text-primary">Advanced Functions</h4>
                    <ul className="list-disc list-inside text-muted-foreground space-y-1">
                        <li><span className="font-bold">√</span>: Square root</li>
                        <li><span className="font-bold">xʸ</span>: Power (x to the power of y)</li>
                        <li><span className="font-bold">sin/cos/tan</span>: Trig functions</li>
                        <li><span className="font-bold">ln/log</span>: Logarithms</li>
                    </ul>
                </div>
                <div className="space-y-2">
                    <h4 className="font-semibold text-primary">Memory</h4>
                    <ul className="list-disc list-inside text-muted-foreground space-y-1">
                        <li><span className="font-bold">MC</span>: Memory Clear</li>
                        <li><span className="font-bold">MR</span>: Memory Recall</li>
                        <li><span className="font-bold">M+/M-</span>: Add/Subtract from memory</li>
                    </ul>
                </div>
                <div className="space-y-2">
                    <h4 className="font-semibold text-primary">Result Logging</h4>
                    <ul className="list-disc list-inside text-muted-foreground space-y-1">
                        <li>Save results with types and comments</li>
                        <li>Export history to JSON, CSV, or TXT</li>
                        <li>Import results from a JSON file</li>
                    </ul>
                </div>
            </CardContent>
        </Card>

        <footer className="text-center mt-8 pt-6 text-xs text-muted-foreground border-t border-white/10">
          <p>Autoria de WazzimaGiygg e parceria com DeepSeek, onde Chronus não é ninguém</p>
          <p className="mt-1">Built with Next.js, Tailwind CSS, and ShadCN/UI.</p>
        </footer>
      </div>
    </div>
    </TooltipProvider>
  );
}
