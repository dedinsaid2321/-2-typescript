//Типы
type Currency = "RUB";
type Money = {amount: number; currency: Currency}
type InvoiceStatus = "draft"|"issued"|"paid"|"void"

type Discount = 
    | { type: "percent"; value: number } 
    | { type: "fixed"; value: number };

interface Billable{
    title: string;
    total(): Money;
}

abstract class InvoiceLine implements Billable{
    public readonly title: string;

    protected constructor(title: string, protected readonly qty: number){
        this.title = title
    }

    protected abstract uniPrice(): Money

    public total(): Money {
        const price = this.uniPrice()
        return {amount: price.amount * this.qty, currency: price.currency}
    }
}

class LaborLine extends InvoiceLine {
    constructor(title: string, qtyHours: number, private readonly rubPerHour: number){
        super(title, qtyHours)
    }
    protected uniPrice(): Money{
        return {amount: this.rubPerHour, currency: "RUB"}
    }
}

class Invoice{
    private status: InvoiceStatus = "draft"
    public discount?: Discount;

    constructor(public readonly id: string, private readonly lines: Billable[]){}

    public issue(): void{
        if (this.status !== "draft") throw new Error("Can issue only from draft")
        this.status = "issued"
    }

    public markPaid(): void{
        if(this.status !== "issued") throw new Error("Can pay only issue Invoice")
        this.status = "paid"
    }

    public getStatus(): InvoiceStatus{
        return this.status
    }

    public getLines(): readonly Billable[]{
        return this.lines
    }
}

class InvoiceCalc {
    public calcul(invoice: Invoice): Money{
        const total = invoice.getLines().reduce(
            (acc, line) => ({amount: acc.amount + line.total().amount, currency: "RUB" as Currency}),
        {amount: 0, currency: "RUB" as Currency})

         if (!invoice.discount){
            return total;}

        const discount = invoice.discount;
        let finalAmount = total.amount;

        if (discount.type === "percent") {
            finalAmount = total.amount * (1 - discount.value / 100);
        } else {
            finalAmount = total.amount - discount.value;
        }
        return {
            amount: Math.max(0, finalAmount),
            currency: "RUB"
        };

    }
}

type PaymentResult =
    | {ok:true; paidAt: string; method: string}
    | {ok: false; reason: "declined" | "network_error"; method: string};

interface PaymentMethod {
    methodName: string
    pay(invoice: Invoice, amount: Money): PaymentResult
    
}

class CashPayment implements PaymentMethod{
    public readonly methodName = "cash";

    pay(invoice: Invoice, amount: Money): PaymentResult{
        if(invoice.getStatus() !== "issued") return {ok: false, reason: "declined", method: this.methodName};
        return {ok:true, paidAt: new Date().toISOString(), method: this.methodName}
    }
}

async function demo(){
    const Lines = [
        new LaborLine("диагностика", 2, 1500),
        new LaborLine("монтаж", 12, 4000),
        new LaborLine("выравнивание", 5, 3500),
        new LaborLine("подготовка", 1, 1000),
    ]

    const invoice = new Invoice("INV-2026-0001", Lines)
    const calc = new InvoiceCalc();
    
    console.log("без скидки:", calc.calcul(invoice));

    invoice.discount = { type: "percent", value: 10 };
    console.log("10% скидка:", calc.calcul(invoice));

    invoice.discount = { type: "fixed", value: 5000 };
    console.log("скидка 5000₽:", calc.calcul(invoice));
    
    return invoice
}

demo();

