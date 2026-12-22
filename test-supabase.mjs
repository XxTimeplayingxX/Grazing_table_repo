import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const rawSupabaseUrl =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  'https://gwmrgdbdrsvugtpwqhdu.supabase.co';

const supabaseUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');

const supabaseKey =
  process.env.SUPABASE_PUBLISHABLE_KEY;

const email =
  process.env.SUPABASE_EMAIL;

const password =
  process.env.SUPABASE_PASSWORD;


if (!supabaseUrl) {
  throw new Error('Falta SUPABASE_URL');
}

if (!supabaseKey) {
  throw new Error('Falta SUPABASE_PUBLISHABLE_KEY');
}

if (!email) {
  throw new Error('Falta SUPABASE_EMAIL');
}

if (!password) {
  throw new Error('Falta SUPABASE_PASSWORD');
}


const supabase =
  createClient(
    supabaseUrl,
    supabaseKey
  );


async function main() {

  console.log('1. Probando login...');

  const {
    data: loginData,
    error: loginError
  } =
    await supabase.auth.signInWithPassword({
      email,
      password
    });


  if (loginError) {
    console.error(
      'Error de login:',
      loginError.message
    );

    return;
  }


  console.log(
    'Login correcto:',
    loginData.user.email
  );


  console.log(
    '\n2. Probando lectura de customers...'
  );


  const {
    data: customers,
    error: customersError
  } =
    await supabase
      .from('customers')
      .select('*');


  if (customersError) {

    console.error(
      'Error consultando customers:',
      customersError.message
    );

    return;

  }


  console.log(
    'Customers:',
    customers
  );


  console.log(
    '\n3. Probando perfil actual...'
  );


  const userId =
    loginData.user.id;


  const {
    data: profile,
    error: profileError
  } =
    await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();


  if (profileError) {

    console.error(
      'Error consultando profile:',
      profileError.message
    );

    return;

  }


  console.log(
    'Profile:',
    profile
  );

}


main()
  .catch(error => {

    console.error(
      'Error inesperado:',
      error
    );

  });