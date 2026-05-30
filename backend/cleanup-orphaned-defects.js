require('dotenv').config();
const mongoose = require('mongoose');
const Defect = require('./models/Defect');
const Product = require('./models/Product');
const Branch = require('./models/Branch');

// MongoDB connection
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/branchshop';

mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => {
        console.error('❌ MongoDB connection error:', err);
        process.exit(1);
    });

async function cleanupOrphanedDefects() {
    try {
        console.log('\n🧹 Cleaning up orphaned defects...\n');

        const defects = await Defect.find({});
        const productIds = (await Product.find({}).select('_id')).map(p => p._id.toString());
        const branchIds = (await Branch.find({}).select('_id')).map(b => b._id.toString());
        
        let deleted = 0;
        let kept = 0;

        for (const defect of defects) {
            const productExists = productIds.includes(defect.product.toString());
            const branchExists = branchIds.includes(defect.branch.toString());
            
            if (!productExists || !branchExists) {
                console.log(`🗑️  Deleting orphaned defect ${defect._id}:`);
                console.log(`   - Product exists: ${productExists}`);
                console.log(`   - Branch exists: ${branchExists}`);
                await Defect.findByIdAndDelete(defect._id);
                deleted++;
            } else {
                kept++;
            }
        }

        console.log('\n📊 CLEANUP SUMMARY:');
        console.log('='.repeat(50));
        console.log(`   Total Defects:     ${defects.length}`);
        console.log(`   Deleted (orphans): ${deleted}`);
        console.log(`   Kept (valid):      ${kept}`);
        console.log('='.repeat(50));
        console.log('\n✨ Cleanup completed!\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error during cleanup:', error);
        process.exit(1);
    }
}

// Run cleanup
cleanupOrphanedDefects();
