import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateInvestmentAdvice, InvestmentAdvice } from "@/lib/ollama";
import { toast } from "sonner";
import { ArrowLeft, DollarSign, TrendingUp, AlertTriangle, Sprout, Loader2 } from "lucide-react";

const Advisor = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [advice, setAdvice] = useState<InvestmentAdvice[]>([]);

    const [formData, setFormData] = useState({
        budget: "",
        landSize: "",
        riskTolerance: "",
        location: "",
        soilType: "",
        waterSource: "",
        previousCrops: "",
    });

    const handleInputChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleGetAdvice = async () => {
        if (!formData.budget || !formData.landSize || !formData.riskTolerance || !formData.location || !formData.soilType || !formData.waterSource) {
            toast.error("Please fill in all fields");
            return;
        }

        setLoading(true);
        toast.info("Analyzing market data and generating advice...");

        try {
            const results = await generateInvestmentAdvice(
                parseFloat(formData.budget),
                parseFloat(formData.landSize),
                formData.riskTolerance,
                formData.location,
                formData.soilType,
                formData.waterSource,
                formData.previousCrops
            );
            setAdvice(results);
            if (results.length > 0) {
                toast.success("Investment advice generated!");
            } else {
                toast.error("Failed to generate advice. Please try again.");
            }
        } catch (error: any) {
            console.error(error);
            toast.error(`Error: ${error.message || "Failed to generate advice"}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4 md:p-0">
            <div className="max-w-6xl mx-auto space-y-8">

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Input Form */}
                    <Card className="lg:col-span-1 h-fit shadow-lg border-primary/20">
                        <CardHeader>
                            <CardTitle>Investment Parameters</CardTitle>
                            <CardDescription>Define your constraints</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="budget">Budget (₹ INR)</Label>
                                <div className="relative">
                                    <span className="absolute left-3 top-2.5 text-muted-foreground font-bold">₹</span>
                                    <Input
                                        id="budget"
                                        type="number"
                                        placeholder="50000"
                                        className="pl-9"
                                        value={formData.budget}
                                        onChange={(e) => handleInputChange("budget", e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="landSize">Land Size (Acres)</Label>
                                <div className="relative">
                                    <Sprout className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="landSize"
                                        type="number"
                                        placeholder="5"
                                        className="pl-9"
                                        value={formData.landSize}
                                        onChange={(e) => handleInputChange("landSize", e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="location">Location</Label>
                                <Input
                                    id="location"
                                    placeholder="e.g. Punjab, India"
                                    value={formData.location}
                                    onChange={(e) => handleInputChange("location", e.target.value)}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Soil Type</Label>
                                    <Select onValueChange={(value) => handleInputChange("soilType", value)}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Alluvial">Alluvial</SelectItem>
                                            <SelectItem value="Black">Black</SelectItem>
                                            <SelectItem value="Red">Red</SelectItem>
                                            <SelectItem value="Laterite">Laterite</SelectItem>
                                            <SelectItem value="Desert">Desert</SelectItem>
                                            <SelectItem value="Other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label>Water Source</Label>
                                    <Select onValueChange={(value) => handleInputChange("waterSource", value)}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select source" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Irrigated">Irrigated</SelectItem>
                                            <SelectItem value="Rainfed">Rainfed</SelectItem>
                                            <SelectItem value="Tube Well">Tube Well</SelectItem>
                                            <SelectItem value="Canal">Canal</SelectItem>
                                            <SelectItem value="Other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="previousCrops">Previous Crops (Optional)</Label>
                                <Input
                                    id="previousCrops"
                                    placeholder="e.g. Rice, Wheat"
                                    value={formData.previousCrops}
                                    onChange={(e) => handleInputChange("previousCrops", e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Risk Tolerance</Label>
                                <Select onValueChange={(value) => handleInputChange("riskTolerance", value)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select risk level" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Low">Low - Stable returns, lower risk</SelectItem>
                                        <SelectItem value="Medium">Medium - Balanced growth</SelectItem>
                                        <SelectItem value="High">High - High reward, higher risk</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <Button
                                className="w-full"
                                size="lg"
                                onClick={handleGetAdvice}
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Analyzing...
                                    </>
                                ) : (
                                    <>
                                        <TrendingUp className="mr-2 h-4 w-4" />
                                        Get Advice
                                    </>
                                )}
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Results Display */}
                    <div className="lg:col-span-2 space-y-6">
                        {advice.length === 0 && !loading && (
                            <Card className="border-dashed flex items-center justify-center h-64 bg-muted/50">
                                <div className="text-center text-muted-foreground">
                                    <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                    <p>Enter your parameters to generate investment advice</p>
                                </div>
                            </Card>
                        )}

                        {advice.map((item, index) => (
                            <Card key={index} className="overflow-hidden hover:shadow-md transition-shadow">
                                <div className="p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <h3 className="text-2xl font-bold text-primary">{item.crop}</h3>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${item.riskFactor.toLowerCase() === 'low' ? 'bg-green-100 text-green-700' :
                                                        item.riskFactor.toLowerCase() === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                                            'bg-red-100 text-red-700'
                                                    }`}>
                                                    {item.riskFactor} Risk
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-sm text-muted-foreground">Expected ROI</div>
                                            <div className="text-2xl font-bold text-green-600">{item.roi}%</div>
                                        </div>
                                    </div>

                                    <p className="text-muted-foreground mb-6">{item.reason}</p>

                                    <div className="grid grid-cols-2 gap-4 bg-muted/30 p-4 rounded-lg">
                                        <div>
                                            <div className="text-sm text-muted-foreground mb-1">Est. Cost</div>
                                            <div className="font-semibold">₹{item.estimatedCost.toLocaleString('en-IN')}</div>
                                        </div>
                                        <div>
                                            <div className="text-sm text-muted-foreground mb-1">Est. Revenue</div>
                                            <div className="font-semibold">₹{item.estimatedRevenue.toLocaleString('en-IN')}</div>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Advisor;
