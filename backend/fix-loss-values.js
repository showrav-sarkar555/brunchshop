require('dotenv').config();
const mongoose = require('mongoose');
const Defect = require('./models/Defect');
const Product = require('./models/Product');

// MongoDB connection
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/branchshop';

mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => {
        console.error('❌ MongoDB connection error:', err);
        process.exit(1);
    });

async function fixLossValues() {
    try {
        console.log('\n🔧 Fixing loss values for existing defects...\n');

        // Get all defects without populating first
        const defects = await Defect.find({});
        
        let updated = 0;
        let skipped = 0;

        for (const defect of defects) {
            try {
                // Fetch the product separately
                const product = await Product.findById(defect.product);
                
                if (product && product.costPrice) {
                    const calculatedLoss = defect.quantity * product.costPrice;
                    
                    // Update lossValue
                    defect.lossValue = calculatedLoss;
                    await defect.save();
                    console.log(`✓ Updated defect ${defect._id}: ${defect.quantity} × ${product.costPrice} = ${calculatedLoss}`);
                    updated++;
                } else {
                    console.log(`⚠ Defect ${defect._id}: Product not found or no costPrice (Product ID: ${defect.product})`);
                    skipped++;
                }
            } catch (err) {
                console.log(`❌ Error processing defect ${defect._id}:`, err.message);
                skipped++;
            }
        }

        console.log('\n📊 SUMMARY:');
        console.log('='.repeat(50));
        console.log(`   Total Defects:  ${defects.length}`);
        console.log(`   Updated:        ${updated}`);
        console.log(`   Skipped:        ${skipped}`);
        console.log('='.repeat(50));
        console.log('\n✨ Loss values fixed successfully!\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error fixing loss values:', error);
        process.exit(1);
    }
}

// Run the fix
fixLossValues();
