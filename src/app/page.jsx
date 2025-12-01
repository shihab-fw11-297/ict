'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { TopBar } from '@/components/tradezella/TopBar';
import StrategySettings from '@/components/tradezella/StrategySettings';
import { CandleStickChart } from '@/components/tradezella/CandleStickChart';
import { PlaybackControls } from '@/components/tradezella/PlaybackControls';
import { TradeLog } from '@/components/tradezella/TradeLog';
import { useToast } from '@/hooks/use-toast';
import { runConfluenceEngine } from '@/lib/liquidity';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, ChevronsUpDown, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

const initialSettings = {
  strategy: {
    liquiditySweep: true,
    obMss: true,
    breakerBlocks: true,
    mitigationBlock: false,
    institutionalRange: false,
    asianRange: false,
    fvgImbalance: true,
    liquidityVoid: false,
    obFvgConfluence: true,
    cobMss: true,
    londonKillzone: true,
    newYorkKillzone: true,
    powerOfThree: true,
    londonBreakout: false,
    classicBreakout: false,
  },
  lookback: 20,
  minWickRatio: 0.2,
  equalTolerance: 0.002,
  filterTinySweepsThreshold: 0.0,
  mssConfirmationRequired: true,
  showCandidateOnlyMarkers: true,
  enableAiTradeSignalAnalyzer: false,
  showLiquidityPools: true,
  showSweepWick: true,
  showMss: true,
  showBreakerBlocks: true,
  showMitigationBlocks: true,
  showFvgs: true,
  showAsianRange: true,
  showSLTP: false,

  // MTF Engine Settings
  enableMtfEngine: false,
  showHtfTrends: true,
  showHtfKeyLevels: true,
  htfTimeframe: '4h',
  confluenceScoreThreshold: 3,
  keyLevelProximity: 0.005, // 0.5%
  defaultRiskRewardRatio: 1.5,

  // Qualified Sweep Settings
  enableQualifiedSweepFilters: false,
  minQualifiedWickSize: 0.6,
  requireVolumeConfirmation: true,
  volumeMaPeriod: 20,
  
  // OB Scoring Settings
  enableOrderBlockScoring: true,
  minObScore: 2,

  // FVG Settings
  detectInstitutionalImbalanceZones: true,
  minFvgsPerZone: 2,
  onlyShowZonesAboveThreshold: false,
  
  // Breaker Block Settings
  breakerBlockConfirmation: 'Candle Rejection', // Options: 'Candle Rejection', 'FVG', 'MSS'

  // Mitigation Block Settings
  mitigationBlockConfirmation: 'Rejection Candle', // Options: 'Rejection Candle', 'FVG', 'MSS'

  // COB + MSS Settings
  cobLookbackPeriod: 20,
  cobMinBodyPercentage: 0.5,
  cobRequireMssConfirmation: true,
  cobAllowRefinedEntry: false,

  // London Kill Zone Settings
  londonKzStartTime: 8,
  londonKzEndTime: 12,
  londonKzVolumeConfirmation: true,
  
  // New York Kill Zone Settings
  newYorkKzStartTime: 13,
  newYorkKzEndTime: 17,
  newYorkKzVolumeConfirmation: true,

  // Power of Three Settings
  powerOfThreeAccumulationLookback: 50,
  observeManipulation: true,
  manipulationLookback: 20,
  manipulationVolumeConfirmation: false,
  requireCloseOutsideRange: false,
  enableDistributionEntries: true,
  distributionEntryLookback: 10,
  distributionRiskRewardRatio: 2,
  distributionMssConfirmation: true,

  // Classic Breakout Settings
  classicBreakoutLookback: 20,
  classicBreakoutVolumeSpike: true,
  classicBreakoutEnableRetest: false,

  slBufferPercent: 0.002, // 0.2%
};

const initialSessionSettings = {
  enabled: true,
  asia: true,
  london: true,
  newYork: true,
  overlaps: true,
};

export default function Home() {
  const { toast } = useToast();
  const [settings, setSettings] = useState(initialSettings);
  const [config, setConfig] = useState({
    symbol: 'XAU/USD',
    timeframe: '15m',
    dateRange: {
      from: new Date(new Date().setDate(new Date().getDate() - 30)),
      to: new Date(),
    },
  });
  const [sessionSettings, setSessionSettings] = useState(initialSessionSettings);
  
  const [candles, setCandles] = useState([]);
  const [analysisResult, setAnalysisResult] = useState({ 
    tradeLog: [], 
    liquidityData: { equalHighs: [], equalLows: [] },
    breakerBlocks: [],
    mitigationBlocks: [], 
    fvgs: [], 
    orderBlocks: [],
    continuationOrderBlocks: [],
    dealingRange: null, 
    asianRanges: [],
    powerOfThreeZones: [],
    classicBreakoutZones: [],
    htfKeyLevels: [],
    htfTrend: { direction: 'Ranging', confidence: 0 },
    imbalanceZones: [],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [playbackState, setPlaybackState] = useState({
    playing: false,
    speed: 1, // candles per second
    currentIndex: 0,
  });
  const [viewState, setViewState] = useState({
    zoom: 10, // candle width in pixels
    candleOffset: 0,
  });
  
  const containerRef = useRef(null);

  // Load session settings from local storage on mount
  useEffect(() => {
    try {
      const savedSessionPrefs = localStorage.getItem('sessionOverlayPrefs:v1');
      if (savedSessionPrefs) {
        setSessionSettings(JSON.parse(savedSessionPrefs));
      }
    } catch (e) {
      console.error("Failed to load session preferences from local storage", e);
    }
  }, []);

  // Save session settings to local storage on change
  useEffect(() => {
    try {
      localStorage.setItem('sessionOverlayPrefs:v1', JSON.stringify(sessionSettings));
    } catch (e) {
      console.error("Failed to save session preferences to local storage", e);
    }
  }, [sessionSettings]);

  const handleFetchData = useCallback(async () => {
    setIsLoading(true);
    setPlaybackState(prev => ({ ...prev, playing: false, currentIndex: 0 }));
    setAnalysisResult({ 
        tradeLog: [], 
        liquidityData: { equalHighs: [], equalLows: [] },
        breakerBlocks: [],
        mitigationBlocks: [], 
        fvgs: [], 
        orderBlocks: [],
        continuationOrderBlocks: [],
        dealingRange: null, 
        asianRanges: [],
        powerOfThreeZones: [],
        classicBreakoutZones: [],
        htfKeyLevels: [],
        htfTrend: { direction: 'Ranging', confidence: 0 },
        imbalanceZones: [],
    });
    
    try {
      const { symbol, timeframe, dateRange } = config;
      if (!dateRange.from || !dateRange.to) {
        toast({ title: 'Error', description: 'Please select a valid date range.', variant: 'destructive' });
        setIsLoading(false);
        return;
      }
      const apiUrl = `/api/finage?symbol=${symbol}&timeframe=${timeframe}&start=${dateRange.from.toISOString().split('T')[0]}&end=${dateRange.to.toISOString().split('T')[0]}`;
      
      const response = await fetch(apiUrl);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to fetch data: ${response.statusText}`);
      }
      
      const data = await response.json();
      if (!data.candles || data.candles.length === 0) {
        toast({ title: 'No Data', description: 'No candle data found for the selected range.', variant: 'destructive' });
        setCandles([]);
        return;
      }
      
      setCandles(data.candles);
      setPlaybackState(prev => ({...prev, currentIndex: data.candles.length > 0 ? data.candles.length -1 : 0}))
      toast({ title: 'Success', description: `Loaded ${data.candles.length} candles for ${symbol}.` });
    } catch (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      setCandles([]);
    } finally {
      setIsLoading(false);
    }
  }, [config, toast]);

  useEffect(() => {
    handleFetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (candles.length > 0) {
      const runAnalysis = async () => {
        setIsLoading(true);
        try {
          const result = await runConfluenceEngine(candles, settings, config);
          setAnalysisResult(result);
          
        } catch (error) {
          console.error("Analysis Error:", error);
          toast({ title: 'Analysis Failed', description: 'Could not analyze trade signals.', variant: 'destructive' });
        } finally {
          setIsLoading(false);
        }
      };
      runAnalysis();
    }
  }, [candles, settings, config, toast]);

  const markers = useMemo(() => {
    const logSource = analysisResult.tradeLog || [];
    
    return logSource
      .filter(log => {
        if (!settings.showCandidateOnlyMarkers && log.type.includes('candidate')) {
            return false;
        }
        if (log.type.includes('Manipulation') && !settings.observeManipulation) {
            return false;
        }
        return true;
      })
      .map(log => {
        const candleIndex = candles.findIndex(c => c.time === log.time);
        if (candleIndex === -1) return null;
        
        return {
          index: candleIndex,
          type: log.type,
          price: log.price,
          notes: log.notes,
          score: log.score,
          sl: log.sl,
          tp: log.tp,
          isApproved: log.isApproved,
          mssIndex: log.mssIndex, // Pass mssIndex for drawing
        };
      }).filter(Boolean);
  }, [analysisResult.tradeLog, candles, settings.showCandidateOnlyMarkers, settings.observeManipulation]);
  
  const displayedTradeLog = useMemo(() => {
    return (analysisResult.tradeLog || [])
      .filter(log => {
        const candleIndex = candles.findIndex(c => c.time === log.time);
        return candleIndex !== -1 && candleIndex <= playbackState.currentIndex;
      })
      .sort((a, b) => b.time - a.time);
  }, [analysisResult.tradeLog, candles, playbackState.currentIndex]);

  const handleZoom = (factor) => {
    setViewState(prev => ({ ...prev, zoom: Math.max(2, Math.min(100, prev.zoom * factor)) }));
  };

  const handleJumpTo = (position) => {
    if (!containerRef.current || candles.length === 0) return;
    
    if (position === 'start') {
      setViewState(prev => ({ ...prev, candleOffset: 0 }));
    } else if (position === 'end') {
      const canvasWidth = containerRef.current.getBoundingClientRect().width;
      const rightPadding = 80;
      const candlesOnScreen = Math.floor((canvasWidth - rightPadding) / viewState.zoom);
      const newOffset = Math.max(0, candles.length - candlesOnScreen);
      setViewState(prev => ({ ...prev, candleOffset: newOffset }));
    }
  };
  
  // Auto-pan logic
  useEffect(() => {
    if (playbackState.playing && !isDragging) {
        const canvasWidth = containerRef.current?.getBoundingClientRect().width || 0;
        const rightPadding = 80;
        const candlesOnScreen = Math.floor((canvasWidth - rightPadding) / viewState.zoom);
        const playbackX = (playbackState.currentIndex - viewState.candleOffset) * viewState.zoom;

        // If playback cursor is near the right edge, pan the view
        if (playbackX > canvasWidth - rightPadding - viewState.zoom * 10) {
            const targetOffset = Math.max(0, playbackState.currentIndex - candlesOnScreen + 10);
            if (viewState.candleOffset !== targetOffset) {
                setViewState(prev => ({ ...prev, candleOffset: targetOffset }));
            }
        }
    }
  }, [playbackState.currentIndex, playbackState.playing, viewState.zoom, viewState.candleOffset, isDragging]);

  const CollapsibleTriggerButton = ({ sectionName }) => (
    <CollapsibleTrigger asChild>
      <Button variant="ghost" className="w-full justify-between px-4">
        <span className="text-base font-semibold">{sectionName}</span>
        <ChevronsUpDown className="h-4 w-4" />
      </Button>
    </CollapsibleTrigger>
  );

  return (
    <div className="flex h-screen w-full flex-col bg-background font-sans text-foreground">
      <Collapsible>
        <CollapsibleTrigger asChild>
            <Button variant="ghost" className="w-full justify-between px-4 border-b">
                <span className="text-lg font-semibold">Configuration</span>
                <ChevronsUpDown className="h-4 w-4" />
            </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <TopBar 
            config={config} 
            setConfig={setConfig} 
            onFetchData={handleFetchData} 
            isLoading={isLoading}
            sessionSettings={sessionSettings}
            setSessionSettings={setSessionSettings}
           />
        </CollapsibleContent>
      </Collapsible>
      
      <main className="flex flex-1 flex-col gap-2 overflow-hidden p-4 pt-2">
        <Collapsible className="rounded-2xl border bg-card shadow-md">
           <CollapsibleTriggerButton sectionName="Strategy Settings" />
          <CollapsibleContent>
            <StrategySettings settings={settings} setSettings={setSettings} />
          </CollapsibleContent>
        </Collapsible>

        <div className="flex-1 flex flex-col gap-2 overflow-hidden">
          <Card ref={containerRef} className="flex-1 overflow-hidden shadow-lg rounded-2xl relative">
            <CardContent className="h-full p-0">
              {isLoading && candles.length === 0 ? (
                <div className="h-full w-full flex items-center justify-center">
                  <div className="w-1/2 space-y-4">
                    <Skeleton className="h-8 w-3/4" />
                    <Skeleton className="h-32 w-full" />
                    <Skeleton className="h-8 w-1/2" />
                  </div>
                </div>
              ) : candles.length > 0 ? (
                <CandleStickChart
                  candles={candles}
                  markers={markers}
                  playbackIndex={playbackState.currentIndex}
                  isPlaying={playbackState.playing}
                  viewState={viewState}
                  setViewState={setViewState}
                  setIsDragging={setIsDragging}
                  liquidityData={analysisResult.liquidityData}
                  breakerBlocks={analysisResult.breakerBlocks}
                  mitigationBlocks={analysisResult.mitigationBlocks}
                  orderBlocks={analysisResult.orderBlocks}
                  continuationOrderBlocks={analysisResult.continuationOrderBlocks}
                  fvgs={analysisResult.fvgs}
                  imbalanceZones={analysisResult.imbalanceZones}
                  dealingRange={analysisResult.dealingRange}
                  asianRanges={analysisResult.asianRanges}
                  powerOfThreeZones={analysisResult.powerOfThreeZones}
                  classicBreakoutZones={analysisResult.classicBreakoutZones}
                  htfKeyLevels={analysisResult.htfKeyLevels}
                  htfTrend={analysisResult.htfTrend}
                  sessionSettings={sessionSettings}
                  settings={settings}
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center">
                  <p className="text-muted-foreground">Select parameters and load data to begin.</p>
                </div>
              )}
            </CardContent>
             <div className="absolute top-2 right-2 flex items-center gap-1 z-10">
               <Button variant="outline" size="icon" onClick={() => handleJumpTo('start')} disabled={candles.length === 0} aria-label="Jump to Start">
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={() => handleZoom(0.9)} aria-label="Zoom Out">
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={() => handleZoom(1.1)} aria-label="Zoom In">
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={() => handleJumpTo('end')} disabled={candles.length === 0} aria-label="Jump to End">
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </Card>
          
          <Collapsible className="rounded-2xl border bg-card shadow-md">
            <CollapsibleTriggerButton sectionName="Trade Log" />
            <CollapsibleContent>
              <TradeLog tradeLog={displayedTradeLog} />
            </CollapsibleContent>
          </Collapsible>
        </div>
      </main>
    </div>
  );
}
