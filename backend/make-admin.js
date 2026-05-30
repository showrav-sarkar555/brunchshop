require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function makeAdmin() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/branchshop');
        console.log('Connected to MongoDB');

        // Get your email (the one you used to sign in with Google)
        const email = process.argv[2];
        
        if (!email) {
            console.log('\nUsage: node make-admin.js your-email@gmail.com');
            process.exit(1);
        }

        const user = await User.findOne({ email: email });
        
        if (!user) {
            console.log(`\n❌ User with email ${email} not found`);
            process.exit(1);
        }

        user.role = 'admin';
        user.isActive = true;
        await user.save();

        console.log(`\n✅ ${user.name} is now an ADMIN!`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Role: ${user.role}`);
        console.log(`\n🔄 Refresh your browser and you'll have admin access\n`);
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

makeAdmin();
